---
title: "Design a URL Shortener (that survives going viral)"
slug: url-shortener
level: use-cases
module: large-scale-systems
order: 23
reading_time_min: 20
concepts: [caching, hot-keys, cdn-edge-caching, request-coalescing, read-replicas, horizontal-scaling, redis-cluster]
use_cases: [url-shortener]
prerequisites: [caching-fundamentals, hot-partitions, cdn, thundering-herd, load-balancing, database-replication]
status: published
---

# Design a URL Shortener (that survives going viral)

> **Use case:** the redirect service behind a bit.ly / TinyURL — given a short code, return the
> original URL. The *base* design (code generation, schema, 301 vs 302, cache-in-front-of-DB) is the
> Foundations capstone: [Capstone — Design a URL Shortener](../content/00-foundations/51-capstone-design-a-url-shortener.md).
> **This walkthrough picks up where that ends** and answers the harder, real-world follow-up interviewers
> actually ask: *"It's been running fine for months. During the IPL final a celebrity posts one short
> link, tens of millions click it in minutes, and the redirect service starts failing. Debug it, then
> redesign so it never happens again."*
> **Core challenge:** not storage, not writes — a single **hot key** melting one cache node and
> cascading into the database.

The base URL shortener is a giant durable hash map, and its own estimation proves storage and writes
are trivial. So why does it fall over? Because "read-heavy" and "one link goes viral" are *different*
problems. Steady read-heavy traffic spreads across millions of keys and shards evenly. A viral link
concentrates **all** of that traffic onto **one** key — and no amount of sharding helps when every
request wants the same shard. This is the hot-key problem, and it's the whole design.

## 1 · Clarify requirements

**Functional**
- Redirect `short → long` correctly and fast (the hot path — everything below serves this).
- Create short URLs (write path — low volume, largely out of scope here; see the capstone).

**Non-functional**
- **Extremely read-heavy** and **spiky**: a normal day is millions of distinct redirects; a viral
  event is tens of millions of hits on **one** code within minutes.
- **Low latency** on redirect (sub-millisecond lookup; it's a hash-map read, nothing more).
- **Highly available**: a single popular link must never take down redirects for every *other* link.
- **Graceful under surge**: 1000× traffic on one key should degrade to "slightly slower," never "down."

```reveal
{
  "prompt": "The base design is already cache-first and read-optimized. Why does a single viral link still break it, when millions of ordinary redirects per second don't?",
  "answer": "Because the two workloads stress completely different things. Ordinary read-heavy traffic is millions of requests spread across millions of distinct short codes — those keys hash across all cache shards and DB replicas roughly evenly, so each node carries its fair share and horizontal scaling works: add nodes, spread load. A viral link is the opposite: tens of millions of requests all asking for the SAME key (e.g. abc123). Consistent hashing sends every one of those to the single shard that owns that key, so one Redis node saturates its CPU/network while every other node sits idle. Adding more shards does nothing — the key still lives on exactly one of them. That's a hot key (a hot partition): load concentration, not load volume, is the failure. The fix isn't 'more capacity spread wider'; it's 'replicate this one hot value into many places so the requests fan out' — CDN edges, per-server local memory, cache replication. Recognizing that the problem is concentration on one key, not total throughput, is the entire insight."
}
```

## 2 · Estimate the scale

The base capstone sized *storage* and *steady* QPS. The viral event needs a different number — the
**instantaneous load on one key**:

```calc
{
  "title": "Peak QPS on a single viral key",
  "inputs": [
    { "key": "clicks", "label": "Clicks on the one link", "default": 25000000 },
    { "key": "windowMin", "label": "Over how many minutes", "default": 5 }
  ],
  "formula": "clicks / (windowMin * 60)",
  "resultLabel": "Requests/sec to ONE key",
  "resultUnit": "QPS"
}
```

```calc
{
  "title": "DB load if the cache stops absorbing that key",
  "inputs": [
    { "key": "keyQps", "label": "QPS on the hot key", "default": 83000 },
    { "key": "cacheMissRate", "label": "Fraction that fall through to DB", "default": 1 }
  ],
  "formula": "keyQps * cacheMissRate",
  "resultLabel": "Extra DB read QPS",
  "resultUnit": "QPS"
}
```

> 25M clicks in 5 minutes ≈ **~83,000 QPS on one key**. If the cache node serving that key slows or
> times out, those ~83k QPS fall straight through to a database that normally handles a few thousand —
> a **20×+ read spike on a single row**. That's the cascade the incident is really about. The
> engineering target: keep that key's traffic from ever concentrating on one node, and never let a
> cache blip flood the DB.

## 3 · The cascade — what actually fails

Before fixing anything, trace the failure so you fix the *cause*, not the *victim*:

```flow
{
  "title": "How one viral link takes everything down",
  "nodes": [
    { "label": "Celebrity tweet", "detail": "One short link posted to millions of followers." },
    { "label": "Millions of clicks", "detail": "All requesting the same short code, within minutes." },
    { "label": "Redis hot key", "detail": "Consistent hashing sends every request to the single shard owning that key. One node saturates; the rest idle." },
    { "label": "Redis slow", "detail": "That node's CPU/network maxes out; lookups for the hot key (and its shard-mates) get slow and start timing out." },
    { "label": "DB flooded", "detail": "Timed-out requests fall back to the database — tens of thousands of QPS on one row." },
    { "label": "Connection pool exhausted", "detail": "The DB can't answer fast enough; app servers hold connections waiting; the pool drains." },
    { "label": "Redirect failure", "detail": "New requests can't get a connection → errors/timeouts for EVERY link, not just the viral one." }
  ],
  "note": "The database is the victim, not the cause. The cause is one key overloading one cache node; the DB flood and pool exhaustion are downstream. Fix the concentration and the whole chain never starts."
}
```

```reveal
{
  "prompt": "During the incident the database is on fire — CPU pinned, connection pool exhausted. Why is 'scale the database' the wrong first move?",
  "answer": "Because the database is the victim, not the root cause. The DB only got flooded because the cache stopped absorbing the hot key: one Redis node saturated, its lookups timed out, and those requests fell back to the DB. So the DB spike is a symptom two hops downstream from the actual problem (one key concentrated on one cache node). Scaling the DB — bigger instance, more replicas — treats the symptom: you might survive this spike, but you've now provisioned expensive DB capacity to serve a single row that should never touch the DB at all, and the next viral link overruns the new ceiling too. The correct first move is upstream: stop the hot key from concentrating and from ever reaching the DB — CDN edge caching, per-server local memory, cache replication, request coalescing. Get 99.9% of redirects served before the DB, and the DB never sees the spike. Fix the cause (concentration on one node) and the entire cascade — Redis saturation, DB flood, pool exhaustion — never starts. DB read replicas are still worth adding, but as defense-in-depth, not the primary fix."
}
```

## 4 · The core problem: why sharding doesn't fix a hot key

The instinct is "one Redis node is overloaded → run a Redis Cluster." It helps with *total* capacity
but **does not** fix a hot key:

```compare
{
  "options": [
    { "label": "Single Redis", "points": ["One node holds every key", "Viral key saturates that one node", "All redirects slow when it does", "Clearly insufficient for the spike"] },
    { "label": "Redis Cluster (sharded)", "points": ["Keys spread across N shards by hash", "Great for millions of DISTINCT hot keys", "But one key still lives on ONE shard", "Viral key still saturates that single shard — hot key unsolved"] },
    { "label": "Replicate the hot key", "points": ["Copy the popular value to many places", "Requests fan out instead of concentrating", "Local per-server memory + CDN edge + cache replicas", "This is what actually fixes it"] }
  ]
}
```

```reveal
{
  "prompt": "Redis Cluster shards keys across many nodes. Why doesn't that solve the single-viral-key problem?",
  "answer": "Sharding distributes DISTINCT keys across nodes — key A to shard 1, key B to shard 2, and so on — so it scales total throughput when load is spread over many keys. But a single key is deterministically mapped (by consistent hashing) to exactly one shard. When 83,000 QPS all target abc123, every one of those requests routes to the one shard that owns abc123; the other shards stay idle. Sharding gave you more nodes but the hot key can only ever use one of them. So the fix has to change WHERE the value lives, not how many shards exist: replicate the hot value so requests can be answered from many places. Layer it — the CDN edge answers most repeats without reaching you at all; each redirect server keeps ultra-popular codes in its OWN local memory (so N app servers = N copies, load fans out across all of them); and you can replicate the hot key across multiple Redis nodes so reads distribute. Redis Cluster is still worth running for aggregate capacity and failure isolation, but it's orthogonal to the hot key — replication of the hot value is the actual answer."
}
```

## 5 · The fix: layer the read path so the hot key fans out

Push the answer as close to the user as possible, so each layer absorbs the vast majority and only
the remainder falls through. Read it top (closest to user) to bottom (source of truth):

```layers
{
  "title": "Layered read path — each layer absorbs the hot key so the next barely sees it",
  "layers": [
    { "label": "CDN edge", "detail": "For a cacheable redirect, edge servers return the 301/302 directly — millions of repeat clicks on the viral link never reach your infrastructure at all. The single most effective layer for a hot key." },
    { "label": "Local in-memory cache (per redirect server)", "detail": "Each stateless redirect server keeps ultra-popular codes in its OWN process memory. N servers = N copies of the hot value, so load fans out across the whole fleet instead of onto one Redis node. Nanosecond lookups, zero network." },
    { "label": "Redis (cluster + hot-key replication)", "detail": "Shared cache for the long tail. Cluster for aggregate capacity; replicate popular keys across nodes so even a hot key's Redis traffic distributes. Contacted only occasionally now." },
    { "label": "Database (+ read replicas)", "detail": "Source of truth. In steady state 99.9% of reads never reach it. Read replicas absorb any residual read load; only writes hit the primary." }
  ]
}
```

> **Goal: 99.9% of redirects answered before the database.** The viral key is served overwhelmingly
> from CDN edges and per-server local memory — so no single node, and certainly not the DB, ever sees
> the full 83k QPS.

**a) CDN edge caching — yes, for redirects.** Most people associate CDNs with images and video, but a
redirect *response* is cacheable too: for a popular code the CDN edge returns the HTTP redirect
directly, so those millions of repeat clicks terminate at the edge and never touch your backend. This
is the highest-leverage layer for a viral link. (Use a short edge TTL so a changed/expired mapping
doesn't get pinned; recall the 301-vs-302 dial — 301 is cacheable and offloads best, 302 keeps
control/analytics.)

**b) Local in-memory cache — the hot-key equalizer.** Each redirect server keeps the handful of
ultra-popular codes in its *own* process memory. This is what actually beats the hot key: with N app
servers, the viral value exists in N places, so the same-key load **fans out across the entire fleet**
instead of hammering one Redis shard. Lookups are nanoseconds with no network hop.

```fanout
{
  "title": "Local cache turns one hot key into N copies — load fans out",
  "source": "Load balancer",
  "targets": [
    { "label": "Redirect svc (abc123 in local RAM)", "detail": "Serves the viral key from its own memory — no Redis hop." },
    { "label": "Redirect svc (abc123 in local RAM)", "detail": "Same value, own copy. This server absorbs its share of the spike." },
    { "label": "Redirect svc (abc123 in local RAM)", "detail": "Every stateless server holds the hot value → the fleet splits the load." },
    { "label": "Redirect svc (abc123 in local RAM)", "detail": "Redis is now contacted only occasionally, for the long tail." }
  ],
  "note": "The hot key no longer maps to one node. N servers = N copies, so 83k QPS splits ~evenly across the fleet. Stateless servers mean autoscaling just adds more copies."
}
```

**c) Request coalescing (single-flight).** Even within one server, when a hot key *is* missing (cold
start, TTL expiry), thousands of concurrent requests would each try to reload it — a stampede. Coalesce
them: the first request fetches; all others **wait for that same result** instead of firing duplicate
DB queries. This is the classic thundering-herd fix and is essential exactly at viral moments.

```reveal
{
  "prompt": "A viral key's cache entry expires at the worst possible moment — mid-spike. Without request coalescing, what happens, and how does coalescing prevent it?",
  "answer": "Without coalescing, the moment the entry expires every concurrent request for that key sees a miss simultaneously — at 83k QPS that's potentially tens of thousands of requests in the same instant — and each independently decides to reload the value from the database. So one expiry converts into a massive synchronized burst of identical DB queries: a cache stampede / thundering herd. The DB, which should have seen ~0 queries for this key, suddenly gets slammed by all of them at once, and that's precisely what exhausts the connection pool and starts the cascade. Request coalescing (single-flight) fixes it: the first request to miss acquires a lock/flag and does the single reload; every other request for the same key blocks briefly and receives that one result when it returns, instead of issuing its own query. So one expiry = exactly one DB read, not tens of thousands. Combine it with TTL jitter (so many keys don't expire at the same tick) and, for a known-viral key, proactive refresh (reload before it expires) so it never goes cold during the spike."
}
```

## 6 · Keep the redirect service stateless → scale horizontally

None of the above works if the app tier can't grow. The redirect service must be **stateless**: it
holds no per-user session, just does a lookup. That's what makes it trivially horizontally scalable —
when CPU climbs, Kubernetes / an autoscaling group just launches more identical instances behind the
load balancer, and each new instance is another local-cache copy of the hot key. No session migration,
no coordination.

```fanout
{
  "title": "Stateless redirect service behind a load balancer",
  "source": "Load balancer",
  "targets": ["Redirect service", "Redirect service", "Redirect service", "Redirect service", "Redirect service"],
  "sink": "Redis / DB",
  "note": "Stateless = interchangeable. Autoscaling adds instances on CPU; each is a fresh local-cache copy of hot keys. Horizontal scaling absorbs request volume; caching absorbs the hot key."
}
```

```reveal
{
  "prompt": "Why is statelessness the precondition that makes every other fix (local cache, autoscaling) actually work?",
  "answer": "Because statelessness makes the redirect servers interchangeable, and interchangeability is what lets you add capacity instantly and safely. A redirect is a pure function of the short code — no session, no per-user state on the server — so any server can handle any request, and the load balancer can spray traffic across the whole fleet without stickiness. That unlocks two things: (1) horizontal autoscaling — when CPU rises during the spike, the platform just boots more identical instances and the LB immediately uses them, with no session migration or draining to coordinate; and (2) the local-cache fan-out — each new stateless instance independently populates its own in-memory copy of the hot key, so scaling out literally multiplies the number of places the viral value can be served from. If servers were stateful (sessions pinned to a node), you couldn't freely add/replace them, sticky routing would re-concentrate load, and a scaled-in node would drop state. Statelessness is the foundation the whole read-path fan-out stands on — which is why a URL shortener keeps all mutable state in the cache/DB and none in the app tier."
}
```

## 7 · Database: replicas, not the front line

A URL shortener is overwhelmingly read-heavy, so the ideal is: **99.9% of reads never touch the
database**, Redis serves almost everything, and the DB is purely the durable **source of truth**. If
residual read load on the DB is still high after cache optimization, add **read replicas** — writes go
to the primary, reads distribute across replicas:

```fanout
{
  "title": "Read replicas absorb residual DB reads",
  "source": "Primary DB (writes)",
  "targets": ["Read replica", "Read replica", "Read replica"],
  "note": "Only writes (new short URLs — low volume) hit the primary. Any read that slips past all cache layers distributes across replicas. But note the order: optimize caching FIRST; replicas are defense-in-depth, not a substitute for keeping reads out of the DB."
}
```

## 8 · Detect it before users complain

The redesign prevents the outage; monitoring catches the *next* viral link early enough to react
(preload the CDN, replicate the key, pre-scale). Watch:

```stepper
{
  "title": "Signals that a link is going viral (and where each points)",
  "steps": [
    { "title": "Redis hot-key metrics", "body": "Per-key request counts / commandstats. A single key's QPS climbing far above the rest is the earliest and most specific signal — this IS the hot key forming." },
    { "title": "Cache hit ratio", "body": "A dropping hit ratio means requests are falling through to slower layers — the cache is losing the battle for the hot key." },
    { "title": "Redirect latency (P95 / P99)", "body": "Tail latency rises before averages do. P99 climbing while P50 is flat = a subset of requests (the hot shard) is suffering." },
    { "title": "Database read QPS", "body": "A spike here means the cache stopped absorbing the hot key and the flood has reached the DB — the cascade is starting." },
    { "title": "Connection pool usage", "body": "Pool nearing exhaustion is the last warning before redirects start failing fleet-wide. Alert well before 100%." },
    { "title": "CDN cache hit % + error rate + autoscaling events", "body": "Low CDN hit % on a hot path = missed edge-caching opportunity; rising error rate = users already affected; scaling events confirm the fleet is reacting." }
  ]
}
```

> The moment one URL starts generating abnormal traffic, react **proactively**: replicate that key
> across cache nodes, preload it into the CDN edge and local caches, and let autoscaling add redirect
> instances — *before* the P99 and DB QPS graphs turn red.

## 9 · Troubleshooting order (run this in the interview / the incident)

When redirects are failing under load, debug top-down along the read path — cheapest, most-upstream
layer first:

```stepper
{
  "title": "Debug a redirect surge, most-upstream first",
  "steps": [
    { "title": "1 · CDN hit ratio", "body": "Is the edge absorbing the popular link? A low hit % on a viral code means millions of avoidable requests are reaching your backend. Fix edge caching first — biggest, cheapest win." },
    { "title": "2 · Redis hot keys", "body": "Identify the concentrated key. If one key dominates, the problem is concentration, not capacity — replicate it and push it into local + edge caches." },
    { "title": "3 · Cache hit rate", "body": "Overall hit ratio dropping? Reads are falling through. Check TTLs, evictions, and whether coalescing is preventing reload stampedes." },
    { "title": "4 · Database read QPS", "body": "If the DB is taking read traffic it shouldn't, the cache layers are leaking. The DB is the victim — stop the leak upstream rather than just scaling the DB." },
    { "title": "5 · Connection pool", "body": "Exhausted pool = requests can't get a DB connection and everything times out. Confirms the flood reached the DB; the real fix is still upstream." },
    { "title": "6 · Scale stateless redirect services", "body": "Once caching is right, absorb raw request volume by adding stateless instances (each a new local-cache copy). Volume is the last thing to scale, after concentration is solved." }
  ]
}
```

## Self-test

```quiz
{
  "question": "During the viral spike, why doesn't switching from a single Redis to a sharded Redis Cluster fix the problem?",
  "options": [
    "Redis Cluster is slower than a single node",
    "A single key still maps to exactly one shard, so all 83k QPS for the viral code hit that one shard while others idle",
    "Redis Cluster can't store URLs",
    "Sharding disables caching"
  ],
  "answer": 1,
  "explanation": "Sharding spreads DISTINCT keys across nodes; it does nothing for one hot key, which deterministically lives on a single shard. You must replicate the hot value (local cache, CDN edge, cache replicas) so requests fan out."
}
```

```quiz
{
  "question": "Which layer most directly turns 'one hot key on one node' into 'load spread across the whole fleet'?",
  "options": [
    "Read replicas on the database",
    "A per-server local in-memory cache — N servers = N copies of the hot value",
    "A bigger connection pool",
    "A faster load balancer"
  ],
  "answer": 1,
  "explanation": "Each stateless server holding the popular code in its own memory means the same-key load fans out across all servers instead of concentrating on one Redis shard. CDN edge caching complements it by absorbing repeats before they even arrive."
}
```

```quiz
{
  "question": "The database's connection pool is exhausted during the incident. The best first response is to:",
  "options": [
    "Immediately provision a much larger database",
    "Fix the upstream cause — keep the hot key served from CDN/local/Redis so the flood never reaches the DB",
    "Restart the application servers",
    "Switch redirects to 302 to add analytics"
  ],
  "answer": 1,
  "explanation": "The DB flood is a downstream symptom of the cache no longer absorbing the hot key. Scaling the DB treats the victim; the fix is upstream — CDN edge, local cache, coalescing — so 99.9% of reads never touch the DB."
}
```

```quiz
{
  "question": "A viral key's cache entry expires mid-spike. Without request coalescing, what happens?",
  "options": [
    "Nothing — the cache refills silently",
    "Tens of thousands of concurrent misses each hit the DB at once — a cache stampede that exhausts the pool",
    "The CDN blocks all traffic",
    "The load balancer reroutes to a replica"
  ],
  "answer": 1,
  "explanation": "Every concurrent request misses simultaneously and independently reloads from the DB — a thundering herd. Single-flight coalescing makes one request reload while the rest wait for its result; add TTL jitter and proactive refresh for known-hot keys."
}
```

## Recap — key terms

Flip each card to check yourself, then move through the deck:

```flashcards
{
  "title": "URL shortener under viral load — key terms",
  "cards": [
    { "front": "Hot key", "back": "One short code receiving a huge share of all traffic. Consistent hashing sends it all to one shard, saturating that node while others idle — concentration, not total volume, is the failure." },
    { "front": "Why sharding doesn't fix a hot key", "back": "Sharding spreads DISTINCT keys across nodes; a single key still lives on exactly one shard. The fix is replicating the hot VALUE (CDN edge, per-server local cache, cache replicas) so requests fan out." },
    { "front": "CDN edge caching of redirects", "back": "Edge servers return the 301/302 for a popular code directly, so repeat clicks never reach your backend. Highest-leverage layer for a viral link (use a short edge TTL)." },
    { "front": "Local in-memory cache", "back": "Each stateless redirect server keeps ultra-popular codes in its own process memory. N servers = N copies → the hot-key load fans out across the whole fleet, in nanoseconds with no network hop." },
    { "front": "Request coalescing (single-flight)", "back": "When a hot key misses, the first request reloads it while all others wait for that one result — preventing tens of thousands of duplicate DB queries (a cache stampede) on expiry." },
    { "front": "The cascade", "back": "Hot key → one Redis node saturates → timeouts fall back to DB → DB flooded → connection pool exhausted → ALL redirects fail. The DB is the victim; fix the concentration upstream." },
    { "front": "Stateless + horizontal scaling", "back": "Redirect servers hold no session, so autoscaling adds interchangeable instances on CPU — each a new local-cache copy of hot keys. Statelessness is what makes the fan-out and autoscaling possible." },
    { "front": "99.9% never touch the DB", "back": "The target for a read-heavy shortener: CDN + local + Redis serve almost everything; the DB is the durable source of truth, protected by read replicas as defense-in-depth." }
  ]
}
```

## Key takeaways

- A URL shortener's hard problem isn't storage or writes (estimation proves those trivial) — it's a
  single **hot key** during a viral event: **concentration of load on one key**, not total volume.
- **Sharding / Redis Cluster does not fix a hot key** — one key maps to one shard. You must **replicate
  the hot value**: CDN edge caching, per-server local memory, cache replication.
- **Layer the read path** so each layer absorbs the hot key before the next sees it — target **99.9% of
  reads answered before the database**; the DB flood and pool exhaustion are downstream symptoms.
- **Local in-memory cache + stateless horizontal scaling** is the hot-key equalizer: N servers = N
  copies, so same-key load fans out across the fleet and autoscaling just adds more copies.
- Protect expiry with **request coalescing** (single-flight) + TTL jitter; **detect** viral links early
  via hot-key metrics, cache hit ratio, P99 latency, DB QPS, and pool usage — then preload proactively.

## Concepts exercised

This design applies, end to end: `caching-fundamentals` + `caching-patterns-overview` (the layered
read path) · `hot-partitions` (the hot key — the core problem) · `cdn` + `edge-computing-and-caching`
(edge caching redirects) · `thundering-herd` (request coalescing on expiry) · `consistent-hashing`
(why one key concentrates on one shard) · `database-replication` + `database-reads-vs-writes` (read
replicas, read-heavy) · `load-balancing` + `vertical-vs-horizontal-scaling` (stateless autoscaling) ·
`single-point-of-failure` (one popular link must not down all redirects). Base design:
[Capstone — Design a URL Shortener](../content/00-foundations/51-capstone-design-a-url-shortener.md).

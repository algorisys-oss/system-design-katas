import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Button, Badge } from "@algorisys/zen-ui-react";
import { fetchChapter } from "../api/client";
import type { Chapter as ChapterType } from "../api/types";
import { Markdown } from "../components/markdown";
import { useAppStore } from "../store/use-app-store";

export function Chapter() {
  const { slug = "" } = useParams();
  const [chapter, setChapter] = useState<ChapterType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isComplete = useAppStore((s) => !!s.completed[slug]);
  const toggleComplete = useAppStore((s) => s.toggleComplete);

  useEffect(() => {
    setChapter(null);
    setError(null);
    fetchChapter(slug)
      .then(setChapter)
      .catch((e) => setError(String(e)));
    window.scrollTo(0, 0);
  }, [slug]);

  if (error) return <div className="content">Couldn’t load chapter: {error}</div>;
  if (!chapter) return <div className="content">Loading…</div>;

  return (
    <div className="content">
      <div className="topbar">
        <Badge variant="soft" color="primary">
          {chapter.readingTimeMin} min · {chapter.status}
        </Badge>
        <Badge variant="outline" color="info">
          {chapter.module}
        </Badge>
      </div>
      <Markdown>{chapter.body}</Markdown>
      <div style={{ marginTop: "2rem" }}>
        <Button
          color={isComplete ? "success" : "primary"}
          variant={isComplete ? "soft" : "solid"}
          onClick={() => toggleComplete(slug)}
        >
          {isComplete ? "✓ Completed" : "Mark complete"}
        </Button>
      </div>
    </div>
  );
}

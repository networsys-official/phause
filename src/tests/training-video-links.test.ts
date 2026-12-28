import { describe, expect, it } from "vitest";
import { getVideoEmbed } from "@/features/docs/docs-types";

describe("training video links", () => {
  it("uses supported embeds for YouTube, Vimeo, Loom, and Drive links", () => {
    expect(getVideoEmbed("https://youtu.be/video123")).toEqual({
      kind: "iframe",
      src: "https://www.youtube-nocookie.com/embed/video123",
    });
    expect(getVideoEmbed("https://vimeo.com/12345678")).toEqual({
      kind: "iframe",
      src: "https://player.vimeo.com/video/12345678",
    });
    expect(getVideoEmbed("https://www.loom.com/share/video123")).toEqual({
      kind: "iframe",
      src: "https://www.loom.com/embed/video123",
    });
    expect(getVideoEmbed("https://drive.google.com/file/d/file123/view")).toEqual({
      kind: "iframe",
      src: "https://drive.google.com/file/d/file123/preview",
    });
  });

  it("keeps uploaded video files inline and returns unsupported hosts as links", () => {
    expect(getVideoEmbed("/api/media/file/video123")).toEqual({
      kind: "file",
      src: "/api/media/file/video123",
    });
    expect(getVideoEmbed("https://videos.example/watch/123")).toEqual({
      kind: "link",
      src: "https://videos.example/watch/123",
    });
  });
});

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
    expect(getVideoEmbed("https://vimeo.com/12345678?share=copy&h=secretHash")).toEqual({
      kind: "iframe",
      src: "https://player.vimeo.com/video/12345678?h=secretHash",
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

  it("normalizes additional common video platforms to their player embeds", () => {
    expect(getVideoEmbed("https://www.dailymotion.com/video/x8abc12")).toEqual({
      kind: "iframe",
      src: "https://www.dailymotion.com/embed/video/x8abc12",
    });
    expect(getVideoEmbed("https://streamable.com/abc123")).toEqual({
      kind: "iframe",
      src: "https://streamable.com/e/abc123",
    });
    expect(getVideoEmbed("https://www.tiktok.com/@creator/video/123456789")).toEqual({
      kind: "iframe",
      src: "https://www.tiktok.com/embed/v2/123456789",
    });
    expect(getVideoEmbed("https://www.instagram.com/reel/abc123/")).toEqual({
      kind: "iframe",
      src: "https://www.instagram.com/reel/abc123/embed/",
    });
    expect(getVideoEmbed("https://acme.wistia.com/medias/w1234abc")).toEqual({
      kind: "iframe",
      src: "https://fast.wistia.net/embed/iframe/w1234abc",
    });
    expect(getVideoEmbed("https://www.facebook.com/watch/?v=123456")).toMatchObject({
      kind: "iframe",
    });
    expect(getVideoEmbed("https://rumble.com/v123abc-example.html")).toEqual({
      kind: "iframe",
      src: "https://rumble.com/embed/v123abc/",
    });
    expect(getVideoEmbed("https://www.twitch.tv/channelname/clip/GreatClip", "training.example")).toEqual({
      kind: "iframe",
      src: "https://clips.twitch.tv/embed?clip=GreatClip&parent=training.example",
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

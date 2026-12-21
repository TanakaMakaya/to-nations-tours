import Image from "next/image";
import {
  RichText,
  type JSXConvertersFunction,
} from "@payloadcms/richtext-lexical/react";
import type { SerializedEditorState } from "lexical";
import type { Media } from "@/payload-types";

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  upload: ({ node }) => {
    const media = node.value as Media | number | string | null;

    if (!media || typeof media !== "object" || !media.url) return null;

    if (!media.mimeType?.startsWith("image")) {
      return (
        <a href={media.url} rel="noopener noreferrer">
          {media.filename}
        </a>
      );
    }

    return (
      <Image
        src={media.url}
        alt={media.alt || ""}
        width={media.width || 1200}
        height={media.height || 800}
        className="my-8 h-auto w-full rounded-3xl"
      />
    );
  },
});


export default function JournalRichText({
  data,
}: {
  data: SerializedEditorState;
}) {
  return (
    <div className="journal-content">
      <RichText data={data} converters={converters} />
    </div>
  );
}

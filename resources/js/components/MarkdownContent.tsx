import type { ReactNode } from 'react';

function isSafeLink(href: string) {
    if (href.startsWith('/') || href.startsWith('#')) return true;
    try {
        const protocol = new URL(href).protocol;
        return protocol === 'https:' || protocol === 'http:' || protocol === 'mailto:';
    } catch {
        return false;
    }
}

function renderInline(text: string): ReactNode[] {
    const tokens =
        text.match(
            /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`|\[[^\]]+\]\([^)]+\))/g,
        ) ?? [];
    const nodes: ReactNode[] = [];
    let remaining = text;

    tokens.forEach((token, index) => {
        const offset = remaining.indexOf(token);
        if (offset > 0) nodes.push(remaining.slice(0, offset));
        const value = token.startsWith('**')
            ? token.slice(2, -2)
            : token.startsWith('__')
              ? token.slice(2, -2)
              : token.startsWith('`')
                ? token.slice(1, -1)
                : token.startsWith('*') || token.startsWith('_')
                  ? token.slice(1, -1)
                  : null;

        if (value !== null) {
            const element = token.startsWith('**') || token.startsWith('__')
                ? <strong>{value}</strong>
                : token.startsWith('`')
                  ? <code className="rounded bg-black/5 px-1 py-0.5 font-mono text-[0.9em]">{value}</code>
                  : <em>{value}</em>;
            nodes.push(<span key={`inline-${index}`}>{element}</span>);
        } else {
            const match = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
            if (match && isSafeLink(match[2])) {
                nodes.push(
                    <a
                        key={`link-${index}`}
                        href={match[2]}
                        target={match[2].startsWith('mailto:') ? undefined : '_blank'}
                        rel="noreferrer"
                        className="font-medium text-primary-700 underline underline-offset-2"
                    >
                        {match[1]}
                    </a>,
                );
            } else {
                nodes.push(token);
            }
        }
        remaining = remaining.slice(offset + token.length);
    });

    if (remaining) nodes.push(remaining);
    return nodes;
}

export default function MarkdownContent({
    content,
    className = '',
}: {
    content: string;
    className?: string;
}) {
    const blocks: ReactNode[] = [];
    let paragraph: string[] = [];
    let listItems: string[] = [];
    let listType: 'ul' | 'ol' | null = null;

    const flushParagraph = () => {
        if (!paragraph.length) return;
        blocks.push(
            <p key={`p-${blocks.length}`} className="mb-4 last:mb-0">
                {renderInline(paragraph.join(' '))}
            </p>,
        );
        paragraph = [];
    };

    const flushList = () => {
        if (!listItems.length || !listType) return;
        const List = listType;
        blocks.push(
            <List
                key={`list-${blocks.length}`}
                className={`mb-4 space-y-1 pl-6 ${listType === 'ol' ? 'list-decimal' : 'list-disc'}`}
            >
                {listItems.map((item, index) => (
                    <li key={`${index}-${item}`}>{renderInline(item)}</li>
                ))}
            </List>,
        );
        listItems = [];
        listType = null;
    };

    content.split(/\r?\n/).forEach((line) => {
        const heading = /^(#{1,3})\s+(.+)$/.exec(line);
        const unorderedItem = /^\s*[-*]\s+(.+)$/.exec(line);
        const orderedItem = /^\s*\d+[.)]\s+(.+)$/.exec(line);

        if (heading) {
            flushParagraph();
            flushList();
            const Heading = heading[1].length === 1 ? 'h2' : 'h3';
            blocks.push(
                <Heading
                    key={`heading-${blocks.length}`}
                    className="mb-3 mt-6 text-lg font-bold first:mt-0"
                >
                    {renderInline(heading[2])}
                </Heading>,
            );
        } else if (unorderedItem || orderedItem) {
            flushParagraph();
            const nextType = unorderedItem ? 'ul' : 'ol';
            if (listType !== nextType) flushList();
            listType = nextType;
            listItems.push((unorderedItem ?? orderedItem)?.[1] ?? '');
        } else if (!line.trim()) {
            flushParagraph();
            flushList();
        } else {
            flushList();
            paragraph.push(line.trim());
        }
    });

    flushParagraph();
    flushList();

    return (
        <div className={className}>
            {blocks.length ? (
                blocks
            ) : (
                <p className="text-neutral-500">Belum ada isi artikel.</p>
            )}
        </div>
    );
}

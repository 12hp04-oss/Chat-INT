import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Check, Terminal } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

const CodeBlock = ({ inline, className, children, ...props }: any) => {
  const [copied, setCopied] = React.useState(false);
  const match = /language-(\w+)/.exec(className || '');
  // Clean up content to prevent double newlines when copying
  const codeContent = String(children).replace(/\n$/, '');

  const handleCopy = () => {
    navigator.clipboard.writeText(codeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!inline && match) {
    const language = match[1];
    return (
      <div className="relative group my-4 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm bg-[#0d0d0d]">
        {/* Code Header - Mac Style */}
        <div className="flex justify-between items-center bg-[#1e1e1e] border-b border-gray-700 px-4 py-2 select-none">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
            </div>
            <span className="ml-3 text-xs font-mono text-gray-400 font-semibold uppercase">{language}</span>
          </div>
          
          <button
            onClick={handleCopy}
            className={`
              flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium transition-all duration-200
              ${copied 
                ? 'bg-green-500/10 text-green-400' 
                : 'text-gray-400 hover:text-white hover:bg-white/10'}
            `}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Đã chép' : 'Sao chép'}
          </button>
        </div>
        
        {/* Code Body */}
        <div className="p-4 overflow-x-auto custom-scrollbar">
          <code className={className} {...props} style={{ fontFamily: "'Fira Code', 'Menlo', 'Monaco', monospace", fontSize: '0.9em', lineHeight: '1.5' }}>
            {children}
          </code>
        </div>
      </div>
    );
  }

  return (
    <code 
      className={className ? className : "bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm font-mono text-pink-500 dark:text-pink-400"} 
      {...props}
    >
      {children}
    </code>
  );
};

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  return (
    <div className="markdown-body text-gray-800 dark:text-gray-200 text-base leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code: CodeBlock,
          a: ({ node, ...props }) => <a className="text-blue-600 dark:text-blue-400 hover:underline font-medium" target="_blank" rel="noreferrer" {...props} />,
          ul: ({ node, ...props }) => <ul className="list-disc pl-5 my-2 space-y-1" {...props} />,
          ol: ({ node, ...props }) => <ol className="list-decimal pl-5 my-2 space-y-1" {...props} />,
          li: ({ node, ...props }) => <li className="pl-1" {...props} />,
          p: ({ node, ...props }) => <p className="mb-3 last:mb-0" {...props} />,
          // Enhanced Table Components
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border-collapse" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => <thead className="bg-gray-50 dark:bg-[#2a2a2a]" {...props} />,
          tbody: ({ node, ...props }) => <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-[#1e1e1e]" {...props} />,
          tr: ({ node, ...props }) => <tr className="hover:bg-gray-50 dark:hover:bg-[#252525] transition-colors" {...props} />,
          th: ({ node, ...props }) => <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider whitespace-nowrap" {...props} />,
          td: ({ node, ...props }) => <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 align-top" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;

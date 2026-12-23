import { PostgreSQL, sql } from '@codemirror/lang-sql';
import { EditorView } from '@codemirror/view';
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { forwardRef } from 'react';

type Props = { value: string; onChange: (v: string) => void; tables: Record<string, string[]>; placeholder: string };

const theme = EditorView.theme({
  '&': { backgroundColor: '#ffffff' },
  '.cm-content': { padding: '14px 0', caretColor: '#5B3DF5' },
  '.cm-cursor': { borderLeftColor: '#5B3DF5', borderLeftWidth: '3px' },
});

const SqlEditor = forwardRef<ReactCodeMirrorRef, Props>(function SqlEditor({ value, onChange, tables, placeholder }, ref) {
  return (
    <CodeMirror
      ref={ref}
      value={value}
      onChange={onChange}
      height="100%"
      className="h-full"
      theme="light"
      placeholder={placeholder}
      extensions={[sql({ dialect: PostgreSQL, schema: tables, upperCaseKeywords: true }), theme, EditorView.lineWrapping]}
      basicSetup={{ foldGutter: false, highlightActiveLine: true, autocompletion: true }}
    />
  );
});

export default SqlEditor;

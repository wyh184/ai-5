import React from 'react';

interface AcademicEditorProps {
  content?: string;
  onUpdate?: (content: string) => void;
  placeholder?: string;
  readOnly?: boolean;
}

const AcademicEditor: React.FC<AcademicEditorProps> = ({
  content = '',
  onUpdate,
  placeholder = '开始撰写您的论文...',
  readOnly = false,
}) => {
  return (
    <div className="border border-gray-200 rounded-lg p-6 min-h-[400px] bg-white">
      <textarea
        className="w-full min-h-[400px] border-none focus:outline-none resize-none"
        value={content}
        onChange={(e) => onUpdate && onUpdate(e.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
      />
    </div>
  );
};

export default AcademicEditor;

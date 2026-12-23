import { ContentListEditor } from "@/components/admin/content-list-editor";

export default function FaqsPage() {
  return (
    <ContentListEditor
      settingKey="faqs"
      title="FAQs"
      description="Questions and answers on the website’s FAQ page, in this order."
      noun="FAQ"
      titleField="question"
      viewPath="/faqs"
      fields={[
        { key: "question", label: "Question", required: true, maxLength: 300 },
        {
          key: "answer",
          label: "Answer",
          type: "textarea",
          required: true,
          maxLength: 3000,
        },
      ]}
    />
  );
}

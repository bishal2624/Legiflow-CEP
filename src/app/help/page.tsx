import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';

export default function HelpPage() {
  return (
    <main>
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle>Help &amp; FAQs</CardTitle>
          <CardDescription>
            Find answers to common questions about the LegiFlow web application.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="item-1">
              <AccordionTrigger>What is LegiFlow?</AccordionTrigger>
              <AccordionContent>
                LegiFlow is an AI-powered tool designed to help you understand
                complex legal documents. You can upload contracts, agreements,
                and policies to get clause-by-clause plain-English summaries,
                risk analysis, key terms extraction, and answers to your
                specific questions.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger>
                How do I use the document analyzer?
              </AccordionTrigger>
              <AccordionContent>
                Navigate to <strong>Upload Documents</strong> from the sidebar,
                upload a PDF, DOCX, TXT, MD, or scanned image file (or paste your
                legal text directly), and click &quot;Analyze Document&quot;.
                LegiFlow will parse the clauses and display tabs for Clause
                Summary, Risk Analysis, Key Info, and Q&amp;A.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger>
                Are scanned PDFs and image files supported?
              </AccordionTrigger>
              <AccordionContent>
                Yes. Text-based PDFs and DOCX files are extracted directly on
                the server. If you upload a scanned PDF (with no embedded text)
                or a PNG/JPG/WEBP image, LegiFlow automatically falls back to
                Gemini AI multimodal OCR when <code>GEMINI_API_KEY</code> is
                configured on the server.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-4">
              <AccordionTrigger>
                Is the analysis legally binding?
              </AccordionTrigger>
              <AccordionContent>
                No. The analysis and sample agreements provided by LegiFlow are
                for informational purposes only and do not constitute legal
                advice. Always consult a qualified legal professional for
                legally binding matters.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-5">
              <AccordionTrigger>How is my data handled?</AccordionTrigger>
              <AccordionContent>
                Uploaded documents are processed on the server solely for
                extraction and AI analysis, and saved history entries are stored
                under your authenticated account in Firebase Firestore (with
                browser storage fallback). Your Gemini AI API key is kept
                strictly on the server via environment variables and is never
                exposed to client browsers.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>
    </main>
  );
}

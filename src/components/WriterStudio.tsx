import {useState} from 'react';
import {CheckCircle2, Download, Feather} from 'lucide-react';
import {AVAILABLE_LANGUAGES} from '../data/seedData';
import type {SubmissionForm, WriterSubmission} from '../types';
import {downloadSubmissionAsText} from '../utils/storage';

interface WriterStudioProps {
  submissions: WriterSubmission[];
  onSubmitWork: (payload: Omit<WriterSubmission, 'id' | 'status' | 'submittedAt'>) => void;
}

const FORMS: SubmissionForm[] = ['Poem', 'Short Story', 'Essay', 'Flash Fiction', 'Book Excerpt'];

export function WriterStudio({submissions, onSubmitWork}: WriterStudioProps) {
  const [title, setTitle] = useState('');
  const [penName, setPenName] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState('English');
  const [form, setForm] = useState<SubmissionForm>('Poem');
  const [content, setContent] = useState('');
  const [allowFreeDownload, setAllowFreeDownload] = useState(true);
  const [error, setError] = useState('');
  const [submittedOk, setSubmittedOk] = useState(false);

  const approvedWorks = submissions.filter((s) => s.status === 'approved');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !penName.trim() || content.trim().length < 20) {
      setError('Please enter a title, your name or pen name, and at least 20 characters of writing.');
      return;
    }
    setError('');
    onSubmitWork({
      title: title.trim(),
      penName: penName.trim(),
      email: email.trim() || 'Not provided',
      language,
      form,
      content: content.trim(),
      allowFreeDownload,
    });
    setTitle('');
    setContent('');
    setSubmittedOk(true);
    setTimeout(() => setSubmittedOk(false), 6000);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Publishing Form */}
        <div>
          <p className="text-xs font-medium text-[#1F4A3E]">Open Publishing Desk</p>
          <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-[#1C1917]">
            Publish Your First Poem, Story, or Chapter
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#57534E]">
            You do not need a full novel to be heard here. Share a four-line poem, a quiet reflection, or an early excerpt in any language—our editorial team reviews every submission inside the Admin panel and publishes approved works straight to the Community Anthology.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5 border border-[#E5E0D8] bg-white p-6 sm:p-8"
          >
            {submittedOk && (
              <div className="flex items-start gap-2.5 rounded-md border border-[#1F4A3E]/30 bg-[#1F4A3E]/5 p-3.5 text-sm text-[#1F4A3E]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Your work has been sent for review! An administrator can approve and publish it straight to the catalog and Community Anthology.
                </span>
              </div>
            )}
            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Work Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Rain on the Windowpane"
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">
                  Author / Pen Name
                </label>
                <input
                  type="text"
                  required
                  value={penName}
                  onChange={(e) => setPenName(e.target.value)}
                  placeholder="Your name"
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Form</label>
                <select
                  value={form}
                  onChange={(e) => setForm(e.target.value as SubmissionForm)}
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                >
                  {FORMS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                >
                  {AVAILABLE_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                  <option value="Other">Other Language</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">
                  Contact Email (optional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="writer@example.com"
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#44403C]">
                Your Writing ({content.trim().length} characters)
              </label>
              <textarea
                rows={8}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste or compose your poem, short story, essay, or opening chapter here..."
                className="w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] p-3.5 font-serif text-[15px] leading-relaxed focus:border-[#1F4A3E] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#44403C]">
              <input
                type="checkbox"
                checked={allowFreeDownload}
                onChange={(e) => setAllowFreeDownload(e.target.checked)}
                className="h-4 w-4 accent-[#1F4A3E]"
              />
              <span>Allow readers to download a free copy once published</span>
            </label>

            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#1F4A3E] px-5 text-sm font-medium text-[#FAF8F4] transition-colors hover:bg-[#173A30] sm:w-auto"
            >
              <Feather className="h-4 w-4" />
              <span>Submit for Publishing</span>
            </button>
          </form>
        </div>

        {/* Community Anthology Column */}
        <div>
          <div className="mb-6 flex items-baseline justify-between border-b border-[#E5E0D8] pb-3">
            <h2 className="font-serif text-2xl font-medium text-[#1C1917]">Community Anthology</h2>
            <span className="text-xs text-[#57534E] tabular-nums">
              {approvedWorks.length} published
            </span>
          </div>

          {approvedWorks.length === 0 ? (
            <div className="border border-[#E5E0D8] bg-[#F2EFE9] p-8 text-center">
              <p className="font-serif text-lg text-[#1C1917]">Waiting for the first voice</p>
              <p className="mt-1 text-sm text-[#57534E]">
                Approved poems and stories will appear here for every reader.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {approvedWorks.map((work) => (
                <article
                  key={work.id}
                  className="border border-[#E5E0D8] bg-white p-6"
                >
                  <div className="flex items-center gap-1.5 text-xs text-[#57534E]">
                    <span>{work.language}</span>
                    <span aria-hidden="true">·</span>
                    <span>{work.form}</span>
                  </div>
                  <h3 className="mt-1.5 font-serif text-2xl font-medium text-[#1C1917]">
                    {work.title}
                  </h3>
                  <p className="mt-0.5 text-sm text-[#57534E]">by {work.penName}</p>
                  <p className="mt-4 whitespace-pre-line font-serif text-[15px] leading-relaxed text-[#292524]">
                    {work.content}
                  </p>
                  {work.allowFreeDownload && (
                    <button
                      type="button"
                      onClick={() => downloadSubmissionAsText(work)}
                      className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-xs font-medium text-[#1C1917] hover:border-[#1F4A3E] hover:text-[#1F4A3E]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Copy</span>
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

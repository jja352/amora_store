import {useState} from 'react';
import {CheckCircle2, Mail, MapPin, Phone} from 'lucide-react';
import {LIFESTYLE_MEDIA} from '../data/lifestyleData';

export function AboutView({onNavigateShop}: {onNavigateShop: (view: 'catalog' | 'flowers' | 'coffee' | 'gifts') => void}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid items-stretch gap-8 border border-[#E5E0D8] bg-white lg:grid-cols-2">
        <div className="flex flex-col justify-center p-8 sm:p-10">
          <p className="text-xs font-medium text-[#8B5A2B]">About Amorahaven</p>
          <h1 className="mt-2 font-serif text-4xl font-medium leading-tight text-[#1C1917]">
            A quiet house for books, blooms, and warm coffee.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-[#57534E]">
            Amorahaven began as a multilingual bookstore and open writing commons. Today it unites three slow rituals under one roof: discovering literature across Urdu, English, Arabic, European, and world traditions; sending freshly wrapped seasonal flowers; and enjoying warm café pours and roasted beans.
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-[#57534E]">
            Every parcel is wrapped with care in natural paper and satin ribbon, with space for a handwritten note. Public-domain classics remain freely readable and downloadable, while print editions, flower bouquets, and coffee orders support thoughtful gifting worldwide.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigateShop('flowers')}
              className="h-10 rounded-md bg-[#A45A49] px-4 text-xs font-medium text-[#FAF8F4] hover:bg-[#8E4C3D]"
            >
              Visit Flower Shop
            </button>
            <button
              type="button"
              onClick={() => onNavigateShop('coffee')}
              className="h-10 rounded-md bg-[#3E2723] px-4 text-xs font-medium text-[#FAF8F4] hover:bg-[#2F1D1A]"
            >
              Visit Coffee Shop
            </button>
            <button
              type="button"
              onClick={() => onNavigateShop('catalog')}
              className="h-10 rounded-md border border-[#1F4A3E] px-4 text-xs font-medium text-[#1F4A3E] hover:bg-[#1F4A3E] hover:text-[#FAF8F4]"
            >
              Browse Books
            </button>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden lg:aspect-auto">
          <picture>
            <source srcSet={LIFESTYLE_MEDIA.pairedBundle.webp} type="image/webp" />
            <img
              src={LIFESTYLE_MEDIA.pairedBundle.jpg}
              alt="Amorahaven cream gift box with fresh roses, clothbound book, whole coffee beans, and ceramic cup"
              width={960}
              height={720}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </picture>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <div className="border border-[#E5E0D8] bg-[#F2EFE9] p-6">
          <p className="font-serif text-xl font-medium text-[#1C1917]">Books &amp; Publishing</p>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
            240+ catalog titles across 24 literary categories alongside open community publishing for poems, stories, and essays.
          </p>
        </div>
        <div className="border border-[#E5E0D8] bg-[#F5EFE9] p-6">
          <p className="font-serif text-xl font-medium text-[#1C1917]">Flower Atelier</p>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
            Hand-tied fresh roses, lilies, tulips, sunflowers, orchids, preserved boxes, and seasonal dried bouquets wrapped to order.
          </p>
        </div>
        <div className="border border-[#E5E0D8] bg-[#EFE6DA] p-6">
          <p className="font-serif text-xl font-medium text-[#1C1917]">Autumn Café</p>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
            Customizable espresso, lattes, iced coffees, matcha, cocoa, house beans, and ceramic accessories curated for calm afternoons.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactView() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Custom Gift or Event Inquiry');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#1F4A3E]">Get in Touch</p>
        <h1 className="mt-2 font-serif text-4xl font-medium text-[#1C1917]">Contact Amorahaven</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#57534E]">
          Questions about wedding flowers, custom gift boxes, bulk book orders, café catering, or writer submissions? Write to us anytime.
        </p>
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-5 border border-[#E5E0D8] bg-[#F2EFE9] p-6 text-sm">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#1F4A3E]" />
            <div>
              <p className="font-medium text-[#1C1917]">Store Inquiries</p>
              <p className="text-[#57534E]">javeriajabeen443@gmail.com</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#1F4A3E]" />
            <div>
              <p className="font-medium text-[#1C1917]">Customer Support Hours</p>
              <p className="text-[#57534E]">Monday – Saturday, 9:00 AM – 8:00 PM</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1F4A3E]" />
            <div>
              <p className="font-medium text-[#1C1917]">Global Dispatch</p>
              <p className="text-[#57534E]">Books, dried florals, beans &amp; gift boxes ship worldwide in PKR (Rs.).</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 border border-[#E5E0D8] bg-white p-6">
          {submitted ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="mb-3 h-8 w-8 text-[#1F4A3E]" />
              <h2 className="font-serif text-2xl font-medium text-[#1C1917]">Message Received</h2>
              <p className="mt-2 max-w-sm text-sm text-[#57534E]">
                Thank you for reaching out. Our team will follow up at the email address you provided.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-5 h-10 rounded-md border border-[#1F4A3E] px-4 text-xs font-medium text-[#1F4A3E]"
              >
                Send Another Note
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#44403C]">Your Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Sana Tariq"
                    className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#44403C]">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm focus:border-[#1F4A3E] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 text-sm"
                >
                  <option>Custom Gift or Event Inquiry</option>
                  <option>Flower Shop &amp; Delivery Date</option>
                  <option>Coffee Shop &amp; Beans Order</option>
                  <option>Bookstore &amp; Publishing</option>
                  <option>Order Support</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#44403C]">Message</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full rounded-md border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-sm focus:border-[#1F4A3E] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-11 rounded-md bg-[#1F4A3E] px-6 text-sm font-medium text-[#FAF8F4] hover:bg-[#173A30]"
              >
                Send Message
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

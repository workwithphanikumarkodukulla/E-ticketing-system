import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Megaphone, X } from 'lucide-react';
import { api } from './api.js';
import './announcements.css';

export default function AnnouncementsFeed() {
  const [announcements, setAnnouncements] = useState([]);
  const [dismissed, setDismissed] = useState([]);
  useEffect(() => { api('/announcements').then((response) => setAnnouncements(response.announcements || [])).catch(() => {}); }, []);
  const visible = announcements.filter((item) => !dismissed.includes(item._id));
  if (!visible.length) return null;
  return <section className="announcement-feed" aria-label="Event announcements"><div className="announcement-feed-heading"><Megaphone size={16} /><span>EVENT UPDATES</span></div><div className="announcement-feed-list"><AnimatePresence initial={false}>{visible.map((item) => <motion.article key={item._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}><div><strong>{item.title}</strong><time>{new Date(item.publishedAt || item.createdAt).toLocaleDateString()}</time><p>{item.body}</p></div><button aria-label={`Dismiss ${item.title}`} onClick={() => setDismissed((current) => [...current, item._id])}><X size={15} /></button></motion.article>)}</AnimatePresence></div></section>;
}

import {useState} from 'react';
import {Edit3, Plus, Trash2, X} from 'lucide-react';
import {
  deletePostFromCloud,
  savePostToCloud,
  seedDefaultPostsToCloud,
} from '../../lib/storeService';
import {ContentPost} from '../../types';

interface AdminPagesViewProps {
  posts: ContentPost[];
  isFromCloud: boolean;
  authorEmail: string;
  onRefreshPosts: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function makeSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100) || `entry-${Date.now()}`
  );
}

export function AdminPagesView({
  posts,
  isFromCloud,
  authorEmail,
  onRefreshPosts,
  onNotify,
}: AdminPagesViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | 'page' | 'post'>('all');
  const [editing, setEditing] = useState<ContentPost | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [kind, setKind] = useState<'page' | 'post'>('post');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setKind('post');
    setStatus('published');
    setExcerpt('');
    setBody('');
    setEditorOpen(true);
  };

  const openEdit = (post: ContentPost) => {
    setEditing(post);
    setTitle(post.title);
    setSlug(post.slug);
    setKind(post.kind);
    setStatus(post.status);
    setExcerpt(post.excerpt);
    setBody(post.body);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    try {
      if (!isFromCloud) {
        await seedDefaultPostsToCloud();
      }
      const cleanSlug = makeSlug(slug.trim() || title.trim());
      const item: ContentPost = {
        id: editing?.id ?? `${cleanSlug.slice(0, 40)}-${Date.now().toString(36)}`,
        title: title.trim(),
        slug: cleanSlug,
        kind,
        status,
        excerpt: excerpt.trim() || body.trim().slice(0, 140),
        body: body.trim(),
        authorEmail,
      };
      await savePostToCloud(item, !editing);
      await onRefreshPosts();
      setEditorOpen(false);
      onNotify(editing ? 'Content updated.' : 'Content published.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: ContentPost) => {
    if (!isFromCloud) {
      await seedDefaultPostsToCloud();
    }
    await deletePostFromCloud(post.id);
    await onRefreshPosts();
    onNotify(`Deleted "${post.title}".`);
  };

  const filtered = posts.filter((p) =>
    kindFilter === 'all' ? true : p.kind === kindFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#141413]">
            Pages & Journal Posts
          </h1>
          <p className="mt-1 text-sm text-[#575753]">
            Author storefront pages, workshop stories, and editorial care guides.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 bg-[#141413] px-5 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E]"
        >
          <Plus className="h-4 w-4" />
          New Page / Post
        </button>
      </div>

      <div className="flex items-center justify-between border border-[#E5E5E2] bg-white p-4">
        <div className="flex gap-1.5">
          {[
            {id: 'all' as const, label: 'All Entries'},
            {id: 'page' as const, label: 'Pages'},
            {id: 'post' as const, label: 'Journal Posts'},
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className={`min-h-[36px] cursor-pointer px-3.5 py-1.5 text-xs font-medium ${
                kindFilter === tab.id
                  ? 'bg-[#141413] text-white'
                  : 'border border-[#E5E5E2] bg-white text-[#575753] hover:text-[#141413]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-[#575753] tabular-nums">
          {filtered.length} entries
        </span>
      </div>

      <div className="overflow-x-auto border border-[#E5E5E2] bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5E5E2] bg-[#FAFAFA] text-xs font-medium text-[#575753]">
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0EC]">
            {filtered.map((post) => (
              <tr key={post.id} className="hover:bg-[#FAFAFA]">
                <td className="px-4 py-3">
                  <p className="font-medium text-[#141413]">{post.title}</p>
                  <p className="max-w-md truncate text-xs text-[#575753]">
                    {post.excerpt}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-[#575753] capitalize">
                  {post.kind}
                </td>
                <td className="px-4 py-3 text-xs text-[#575753]">
                  /{post.slug}
                </td>
                <td className="px-4 py-3 text-xs font-medium">
                  <span
                    className={
                      post.status === 'published'
                        ? 'text-[#2C4A3E]'
                        : 'text-[#575753]'
                    }
                  >
                    {post.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(post)}
                      aria-label={`Edit ${post.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] hover:border-[#141413]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post)}
                      aria-label={`Delete ${post.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#575753] hover:border-red-700 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#E5E5E2] bg-[#FAFAFA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E5E2] bg-white px-6 py-4">
              <h2 className="text-base font-semibold text-[#141413]">
                {editing ? 'Edit Entry' : 'New Page or Journal Post'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label className="block text-xs font-medium text-[#141413]">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!editing) setSlug(makeSlug(e.target.value));
                  }}
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413]">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(makeSlug(e.target.value))}
                    className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413]">
                    Content Type
                  </label>
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value as 'page' | 'post')}
                    className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                  >
                    <option value="post">Journal Post</option>
                    <option value="page">Storefront Page</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413]">
                    Visibility
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'published' | 'draft')
                    }
                    className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413]">
                  Excerpt
                </label>
                <input
                  type="text"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Short one-line summary..."
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-xs text-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413]">
                  Content Body
                </label>
                <textarea
                  rows={7}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="mt-1 w-full border border-[#E5E5E2] bg-white px-3 py-2 text-sm text-[#141413]"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E5E5E2] pt-4">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="min-h-[40px] cursor-pointer border border-[#E5E5E2] bg-white px-4 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] cursor-pointer bg-[#141413] px-5 text-xs font-medium text-white hover:bg-[#2C4A3E]"
                >
                  {saving ? 'Saving...' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import { CmsOrFallback } from './CmsPage';
import StaticPage from './StaticPage';

/**
 * Static routes whose copy the admin can override with a published CMS page of the same slug.
 * /help is the Help Center (HelpPage), edited through the assistant knowledge base instead.
 */
export default function CmsStaticPage({ page }: { page: 'about' | 'terms' | 'privacy' }) {
  return <CmsOrFallback slug={page}><StaticPage page={page} /></CmsOrFallback>;
}

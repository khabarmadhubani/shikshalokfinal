import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { Layout } from "@/components/Layout";

interface CustomPage {
  id: string;
  slug: string;
  title: string;
  content?: string | null;
  imageUrl?: string | null;
  isPublished: boolean;
}

export default function CustomPage() {
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState<CustomPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetch(`/api/custom-pages/${slug}`)
      .then(r => {
        if (!r.ok) { setNotFound(true); setLoading(false); return null; }
        return r.json();
      })
      .then((data: CustomPage | null) => {
        if (data) {
          if (!data.isPublished) { setNotFound(true); } else { setPage(data); }
        }
        setLoading(false);
      })
      .catch(() => { setNotFound(true); setLoading(false); });
  }, [slug]);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin h-8 w-8 rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </Layout>
    );
  }

  if (notFound || !page) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
          <h1 className="text-4xl font-bold text-foreground mb-4">Page Not Found</h1>
          <p className="text-muted-foreground">The page you are looking for does not exist.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-12">
        {page.imageUrl && (
          <div className="w-full aspect-[21/9] rounded-2xl overflow-hidden mb-10 shadow-md">
            <img
              src={page.imageUrl}
              alt={page.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
          {page.title}
        </h1>

        {page.content && (
          <div className="prose prose-lg dark:prose-invert max-w-none text-foreground/90 leading-relaxed whitespace-pre-wrap">
            {page.content}
          </div>
        )}
      </div>
    </Layout>
  );
}

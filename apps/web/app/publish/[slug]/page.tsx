async function getPage(slug: string) {
  const base = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000/api/v1";
  const response = await fetch(`${base}/publish/${slug}`, { cache: "no-store" });
  if (!response.ok) return null;
  return response.json() as Promise<{ snapshot_title: string; snapshot_html: string }>;
}

export default async function PublishedPage({ params }: { params: { slug: string } }) {
  const page = await getPage(params.slug);
  if (!page) {
    return <main className="min-h-screen bg-paper p-10 text-ink">页面不存在或不可访问。</main>;
  }
  return (
    <main className="min-h-screen bg-paper px-6 py-10 text-ink">
      <article className="mx-auto max-w-3xl bg-white p-8 leading-8 shadow-sm">
        <h1 className="mb-6 text-3xl font-semibold">{page.snapshot_title}</h1>
        <div dangerouslySetInnerHTML={{ __html: page.snapshot_html }} />
      </article>
    </main>
  );
}

import React from 'react';
import type { GetServerSideProps } from 'next';
import AdminLayout from '@/components/admin/AdminLayout';
import PostEditor, { type EditablePost } from '@/components/admin/PostEditor';
import { adminPageHeaders, getSessionEmail } from '@/lib/blog/auth';
import { getPostById, listPosts } from '@/lib/blog/store';

interface Props {
  email: string;
  postCount: number;
  post: EditablePost;
}

export default function EditPostPage({ email, postCount, post }: Props) {
  return (
    <AdminLayout title={`Edit: ${post.title}`} email={email} postCount={postCount} crumbs={[{ label: 'Blog', href: '/admin/blog' }, { label: 'Edit Post' }]}>
      <PostEditor key={post.id} initial={post} />
    </AdminLayout>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ req, res, params }) => {
  adminPageHeaders(res);
  const email = getSessionEmail(req);
  if (!email) return { redirect: { destination: '/admin', permanent: false } };
  const id = typeof params?.id === 'string' ? params.id : '';
  const post = /^[a-f0-9]{16}$/.test(id) ? getPostById(id) : null;
  if (!post) return { notFound: true };
  const { id: pid, title, slug, excerpt, content, coverImage, category, author, status, seoTitle, seoDescription } = post;
  const focusKeyword = post.focusKeyword || '';
  const faqs = post.faqs || [];
  return {
    props: {
      email,
      postCount: listPosts().length,
      post: { id: pid, title, slug, excerpt, content, coverImage, category, author, status, seoTitle, seoDescription, focusKeyword, faqs },
    },
  };
};

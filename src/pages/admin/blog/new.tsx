import React from 'react';
import type { GetServerSideProps } from 'next';
import AdminLayout from '@/components/admin/AdminLayout';
import PostEditor, { EMPTY_POST } from '@/components/admin/PostEditor';
import { adminPageHeaders, getSessionEmail } from '@/lib/blog/auth';
import { listPosts } from '@/lib/blog/store';

export default function NewPostPage({ email, postCount }: { email: string; postCount: number }) {
  return (
    <AdminLayout title="Add New Post" email={email} postCount={postCount} crumbs={[{ label: 'Blog', href: '/admin/blog' }, { label: 'Add New' }]}>
      <PostEditor initial={EMPTY_POST} />
    </AdminLayout>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ req, res }) => {
  adminPageHeaders(res);
  const email = getSessionEmail(req);
  if (!email) return { redirect: { destination: '/admin', permanent: false } };
  return { props: { email, postCount: listPosts().length } };
};

if (
  typeof window.BLOG_CONFIG === 'undefined' ||
  !BLOG_CONFIG.supabase?.url ||
  !BLOG_CONFIG.supabase?.anonKey
) {
  console.error('❌ Supabase config missing');
} else if (typeof window.supabase === 'undefined') {
  console.error('❌ Supabase SDK not loaded');
} else {
  const supabaseClient = window.supabase.createClient(
    BLOG_CONFIG.supabase.url,
    BLOG_CONFIG.supabase.anonKey
  );

  // ✅ 全局唯一 client
  window.supabaseClient = supabaseClient;

  console.log('✅ Supabase initialized');
  console.log('📍', BLOG_CONFIG.supabase.url);
}
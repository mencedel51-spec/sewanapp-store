export default async () => {
  try {
    await fetch('https://wfpmlamhoucbtmdcqdmq.supabase.co/rest/v1/unduhan_apk', {
      method: 'POST',
      headers: {
        apikey: 'sb_publishable_dlhim7b5ferdNEhGXx0wXQ_ox1nH5N1',
        Authorization: 'Bearer sb_publishable_dlhim7b5ferdNEhGXx0wXQ_ox1nH5N1',
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({ aplikasi: 'konsultan-seller' })
    });
  } catch (e) {}
  return new Response(null, { status: 302, headers: { Location: '/unduh/konsultan-seller.apk' } });
};

export const config = { path: "/unduh/konsultan-seller" };

export async function onRequest(context) {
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
  return Response.redirect(new URL('/unduh/konsultan-seller.apk', context.request.url), 302);
}

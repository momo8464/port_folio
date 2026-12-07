import { clearCookie } from '../_lib.js';

export async function onRequestPost() {
  return new Response(null, { status: 204, headers: { 'Set-Cookie': clearCookie() } });
}

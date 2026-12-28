// Update notes were removed (December 2026). Accounts that were sent some still have them in KV (upd:<accountId>,
// updates:subs), so deleting an account still clears them.
export async function forgetUpd(env, accountId) {
  await env.HUB_KV.delete('upd:' + accountId);
  const subs = (await env.HUB_KV.get('updates:subs', 'json')) || [];
  if (subs.includes(accountId)) await env.HUB_KV.put('updates:subs', JSON.stringify(subs.filter(id => id !== accountId)));
}

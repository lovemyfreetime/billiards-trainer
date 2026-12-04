/* Set only the public PKCE client ID after Cloudflare verifies the publisher.
   There is no app-owned production relay endpoint or client secret. */
window.BILLIARDS_LIVE_CONFIG ||= Object.freeze({cloudflareClientId:''});

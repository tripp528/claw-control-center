# Networking Research: Free Phone Access for a Local/Self-Hosted Control Center

Status: supporting reference. The shipped baseline is the Node service plus [src/ui.js](/home/tripp/projects/claw-control-center/src/ui.js). This file is research input for networking decisions, not a parallel plan.

Last updated: March 26, 2026 (America/Denver)

This document evaluates the best free ways to make a local/self-hosted control center usable from a phone, starting with same-LAN access and then comparing Tailscale, reverse proxies, Cloudflare Tunnel, and a few other sane free options.

The goal here is practical: get a phone-friendly web UI reachable from an iPhone/Android without turning the box into an exposed public target.

## Executive Recommendation

Use a two-layer approach:

1. **Primary path: local network access on home Wi-Fi**
   - Best for lowest latency, lowest complexity, and zero vendor dependence.
   - Good default when the phone is on the same LAN.

2. **Remote path: Tailscale on the phone + this host on the existing tailnet**
   - Best free remote-access option for this machine.
   - Strong security/effort ratio.
   - Already partially in place on this host.

If a browser-only public URL is required for people who do **not** want the Tailscale app on their phone, the best free public option is:

3. **Cloudflare Tunnel + Cloudflare Access**
   - Use only if you explicitly want internet-reachable access with an identity gate in front.
   - More moving parts and more trust in a third party.
   - Safer than direct port-forwarding, but still a public-exposure architecture.

What I would **not** choose as the primary design:

- **Direct router port-forwarding**: free, but the worst security tradeoff.
- **A reverse proxy by itself**: useful internally, but it is not remote access on its own.
- **Headscale as the starting point**: viable if you want to self-host the coordination plane later, but too much complexity for the first useful version.
- **ZeroTier over Tailscale**: sane product, but the current free plan is materially weaker for this use case.

## Local Findings From This Machine

I inspected the current host rather than assuming a blank slate.

Observed state:

- Wi-Fi interface is on `10.0.0.131/24`.
- Tailscale is installed and connected.
- This machine has Tailscale IP `100.111.168.229`.
- `tailscale status` already shows mobile devices on the tailnet, including Android and iOS nodes.
- `docker` is installed.
- `nginx` is installed but inactive.
- Apache is active and enabled on port `80`.
- A Python `http.server` is currently listening on `0.0.0.0:8000`.
- Some local services are correctly bound to `127.0.0.1`, but others are exposed on all interfaces.

Why this matters:

- This box is **already** serving content on LAN and over the Tailscale interface.
- A control center that binds to `0.0.0.0` will likely become reachable from both the LAN and tailnet immediately.
- Port `80` is already taken by Apache, so dropping in `nginx` or `caddy` as the front door would require either replacing Apache, moving Apache, or using a different port.

Concrete examples from inspection:

- `curl http://127.0.0.1/`, `curl http://10.0.0.131/`, and `curl http://100.111.168.229/` all returned Apache on port `80`.
- `curl http://127.0.0.1:8000/` and `curl http://10.0.0.131:8000/` both returned the Python server.
- Apache vhost reports `*:80 carl.spatiallogic.net` from `/etc/apache2/sites-enabled/000-default.conf`.

Security implication:

The most important operational rule for this project is simple:

- **Default the app to `127.0.0.1`, then intentionally expose it through one controlled path.**

That one rule prevents most accidental overexposure.

## Evaluation Criteria

I compared options on:

- Free to build and run
- Works well from a phone
- Secure enough for a session-monitoring control center
- Low operational complexity
- Good UX on local Wi-Fi and away from home
- Reasonable path to HTTPS/auth without editing app code

## Option 1: Local Network Access Only

### What it is

Expose the control center only on the home LAN, then reach it on the phone by local IP or local DNS while on Wi-Fi.

Example shape:

- App listens on `127.0.0.1:<port>`
- Apache/nginx/Caddy reverse proxies LAN traffic to that local app
- Phone opens `http://10.0.0.131:<port>` or a local hostname

### Why it’s good

- Completely free
- Fastest path
- Lowest complexity
- Lowest third-party dependency
- Great UX when the phone is on the same Wi-Fi

### Problems

- Stops working when the phone leaves the LAN
- Local IPs can change unless DHCP reservation/static lease is used
- mDNS/local hostname behavior can be flaky across phones and routers
- If you bind the app to `0.0.0.0`, you may expose more than intended

### Best use

Use as the baseline access mode even if you later add remote access.

### Security notes

- Prefer binding the app to `127.0.0.1`.
- If using a reverse proxy, restrict it to the LAN interface or trusted networks.
- Do not rely on “nobody knows the port” as security.
- If the UI shows shell/session data, put auth in front of it even on LAN if guests ever join the Wi-Fi.

## Option 2: Tailscale / Tailnet Access

### What it is

Install Tailscale on the phone and access the control center over the tailnet using the Tailscale IP, MagicDNS name, or `tailscale serve`.

This is the strongest free remote-access option for this setup because:

- Tailscale is already installed here.
- The machine is already on a working tailnet.
- Mobile devices already appear on that tailnet.

### Why it’s good

- Excellent security-to-effort ratio
- No router port-forwarding required
- Works on and off home Wi-Fi
- Good mobile app support
- Tailnet-only exposure is much safer than public internet exposure
- MagicDNS makes names saner than memorizing `100.x.y.z`
- `tailscale serve` can expose a localhost web app to the tailnet without changing app code

### What the current docs say

Tailscale’s current official pricing says the free Personal plan is for individuals and includes up to **3 users** and **100 devices**. Tailscale’s pricing docs also say personal-use cases such as homelabs and home VPN remain on the free tier. Tailscale’s Funnel docs say **Funnel is available on the Personal plan**, while `Serve` is the tailnet-only option. Sources:

- https://tailscale.com/pricing
- https://tailscale.com/kb/1251/pricing-faq
- https://tailscale.com/kb/1154/free-plans-discounts/
- https://tailscale.com/docs/features/tailscale-funnel
- https://tailscale.com/docs/features/magicdns

### Serve vs direct tailnet access

There are three realistic Tailscale patterns here:

1. **Direct tailnet IP / MagicDNS**
   - Phone reaches `http://100.111.168.229:<port>` or `http://<machine>.<tailnet>.ts.net:<port>`
   - Simple, minimal magic
   - Good if the app already serves correctly

2. **`tailscale serve`**
   - Tailnet-only publishing of a local service
   - Best if the app binds to `127.0.0.1` and you want a cleaner HTTPS path inside the tailnet
   - Strong option for “no app code changes”

3. **`tailscale funnel`**
   - Internet-facing, public
   - More like Cloudflare Tunnel in exposure model
   - Not my recommended default for this project

### Verified Serve prerequisites on this repo

I verified the current state on March 26, 2026:

- `tailscale serve status` returns `No serve config`
- Tailscale backend state is `Running`
- This machine is connected on tailnet IP `100.111.168.229`
- MagicDNS is enabled with suffix `spatiallogic.net`
- Port `4317` was free before app startup
- The app starts correctly with:

```bash
HOST=127.0.0.1 PORT=4317 node src/server.js
```

- Startup logged:

```json
{"event":"server_started","host":"127.0.0.1","port":4317,"authEnabled":false}
```

- `curl http://127.0.0.1:4317/api/health` returned `200 OK`
- `curl http://127.0.0.1:4317/` returned the HTML dashboard

Based on that, the prerequisites for Tailscale Serve are met.

The exact command to enable tailnet-only access is:

```bash
tailscale serve --bg 4317
```

That command was **not** run during this verification pass.

Important note:

- In the verified startup above, `authEnabled` is `false`, so the app itself is not requiring a bearer token.
- With `tailscale serve --bg 4317`, access would still be limited to authenticated users/devices on the same tailnet, but there would be no additional app-layer auth unless `CONTROL_CENTER_TOKEN` is set.

### Problems

- Requires the Tailscale app on the phone
- Depends on Tailscale’s coordination service unless you later self-host with Headscale
- Personal plan is for personal use; if this becomes an organizational/work system, revisit pricing/terms
- Tailnet DNS and mobile DNS interactions can occasionally be annoying, though direct IP access remains the fallback

### Best use

This should be the main remote-access path.

If I were implementing the first useful version, I would choose:

- Local LAN access when on Wi-Fi
- Tailscale for away-from-home access
- App bound to `127.0.0.1`
- Exposure via a controlled proxy path or `tailscale serve`

### Security notes

- Prefer tailnet-only exposure over public exposure.
- Treat tailnet membership as part of your auth boundary.
- Use Tailscale ACLs/tags if this grows beyond one person.
- Keep sensitive admin pages off `0.0.0.0`.
- If the UI supports mutating actions, still add app auth; network auth alone is better than nothing, not perfect forever.

## Option 3: Reverse Proxy (Apache, Nginx, Caddy)

### What it is

Put a reverse proxy in front of the app to normalize URLs, terminate TLS, add auth, and proxy to a local app on `127.0.0.1`.

### Important clarification

A reverse proxy is **not** an access method by itself.

It solves:

- clean routing
- auth hooks
- headers
- TLS termination
- stable port exposure

It does **not** solve:

- remote access from outside your LAN

You still need one of:

- same-LAN access
- Tailscale/ZeroTier/WireGuard
- Cloudflare Tunnel
- port-forwarding

### Why it’s good

- Very useful as a front door
- Lets the app stay on `127.0.0.1`
- Gives one stable URL and port
- Makes auth and header policy easier
- Good for mobile if you want one clean endpoint

### Machine-specific note

On this machine:

- Apache is already active and enabled on `*:80`
- Nginx is installed but not active
- Caddy is not installed

So the reverse-proxy choices are not symmetrical:

- Reuse Apache
- Replace Apache with another proxy
- Run another proxy on a different port

### Apache vs nginx vs Caddy here

- **Apache**: already present, lowest-friction if you just need a simple local reverse proxy.
- **nginx**: fine, but brings service overlap because Apache already owns port `80`.
- **Caddy**: ergonomically nicest for small self-hosted setups, but not currently installed on this host.

### Best use

Use a reverse proxy as an internal building block, not as the remote-access answer.

The strongest pattern is:

- app on `127.0.0.1:<port>`
- reverse proxy on a deliberate interface/port
- access delivered by LAN or Tailscale

### Security notes

- Keep upstream app on loopback.
- Restrict who can hit the proxy.
- If you add basic auth or SSO at the proxy, assume misconfiguration is possible and avoid exposing mutation endpoints publicly without defense in depth.
- Avoid exposing admin/debug routes accidentally through a broad `proxy_pass` / `reverse_proxy`.

Useful docs:

- Caddy reverse proxy docs: https://caddyserver.com/docs/caddyfile/directives/reverse_proxy
- NGINX admin guide: https://docs.nginx.com/nginx/admin-guide/

## Option 4: Cloudflare Tunnel Free Tier

### What it is

Run `cloudflared` on the machine. It creates an outbound-only tunnel to Cloudflare. You then map a public hostname to the local service and optionally protect it with Cloudflare Access.

### Why it’s good

- No router port-forwarding
- No inbound firewall hole required
- Good browser UX from any phone
- Easy to put an identity gate in front
- Public HTTPS handled for you

### What the current docs say

Cloudflare’s docs say:

- Cloudflare Tunnel is available on all plans
- Tunnels work via outbound connections from `cloudflared`
- You should protect self-hosted apps with Cloudflare Access
- If you publish a tunnel route **without** an Access app, it is available to anyone on the internet
- Cloudflare markets the Zero Trust free plan for up to **50 users**
- Quick Tunnels / TryCloudflare have **no SLA** and are meant for testing and development, not production

Sources:

- https://developers.cloudflare.com/tunnel/
- https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/
- https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/
- https://www.cloudflare.com/products/tunnel/
- https://www.cloudflare.com/zero-trust/products/access/

### Problems

- Public-exposure architecture, even if protected
- More dependence on Cloudflare’s edge and account model
- More operational moving parts than Tailscale
- If misconfigured, you can accidentally publish the app to the whole internet
- Stable named tunnels usually assume you have a domain on Cloudflare DNS or are willing to live inside Cloudflare’s world

### Best use

Use when the remote UX requirement is:

- “open in mobile browser from anywhere”
- without needing a VPN-style app on the phone

This is especially useful for occasional access by a small number of trusted users who can log in through Cloudflare Access.

### Security notes

- Never publish the route before an Access policy exists.
- Treat “public hostname + Access” as safer public exposure, not as “private because login exists”.
- Validate tokens at the origin or use Cloudflare’s “Protect with Access” flow.
- Do not use Quick Tunnels as the long-term production answer.

### My take

Cloudflare Tunnel is the best free **public URL** option.

It is **not** the best default option for this project if the goal is simply “usable from Tripp’s phone,” because Tailscale is already present and introduces less internet-facing surface area.

## Option 5: Direct Router Port-Forwarding

### What it is

Open a router port and forward it to the host.

### Why people do it

- Free
- Universal
- No extra software or vendor account needed if your router supports it

### Why I do not recommend it

- Largest attack surface
- Easy to misconfigure
- No built-in identity layer
- You become responsible for TLS, auth, logging, abuse resistance, and patch cadence
- Terrible default for a control panel that may show process/session state

### Verdict

Only use if you explicitly want to run a public internet service and are willing to treat it like a real public service. For this project, that is unnecessary risk.

## Option 6: ZeroTier

### What it is

Another overlay network product in the same general family as Tailscale.

### Why it’s sane

- Mobile clients exist
- Good conceptual fit for remote phone access
- Lets devices behave like they are on one private network

### Why it loses here

Current official ZeroTier pricing is much tighter than Tailscale for hobby/personal use. The current public pricing page explicitly frames the free Personal plan around **10 devices**. That is enough for some small setups, but materially less generous than Tailscale’s current personal free tier.

Sources:

- https://www.zerotier.com/pricing/
- https://docs.zerotier.com/pricing
- https://docs.zerotier.com/start/

### Verdict

Perfectly sane technology, but not the best free fit here given that:

- Tailscale is already installed
- Tailscale is already connected
- the tailnet already contains phone-class devices
- Tailscale’s current free tier is better for this use case

## Option 7: Headscale

### What it is

A self-hosted control server for a Tailscale-compatible network.

Official description: “An open source, self-hosted implementation of the Tailscale control server.”

Sources:

- https://github.com/juanfont/headscale
- https://headscale.net/stable/setup/install/official/

### Why it’s interesting

- Removes dependence on Tailscale’s hosted control plane
- Attractive if you want more sovereignty over the coordination layer
- Good long-term homelab/self-hosting option

### Why I would not start here

- It is another service to operate
- It is not the fastest path to a usable phone experience
- You still need to think about DNS, DERP/relay behavior, auth, upgrades, and mobile client behavior
- You should expect more careful ops work than with SaaS Tailscale

### Verdict

Interesting future direction if “self-hosted all the way down” becomes important. Not the right first move for this control center.

## Decision Table

| Option | Free | Good on phone | Works away from home | Public exposure | Complexity | My verdict |
| --- | --- | --- | --- | --- | --- | --- |
| LAN only | Yes | Yes, on Wi-Fi | No | No | Low | Baseline local path |
| Tailscale | Yes | Yes | Yes | No by default | Low | Best remote default |
| Reverse proxy only | Yes | Indirectly | No | Depends | Medium | Building block, not answer |
| Cloudflare Tunnel + Access | Yes | Yes | Yes | Yes, identity-gated | Medium | Best free public-URL option |
| Port-forwarding | Yes | Yes | Yes | Yes, raw | Low-medium | Do not default to this |
| ZeroTier | Yes | Yes | Yes | No by default | Low-medium | Sane, but weaker free fit |
| Headscale | Yes | Yes | Yes | No by default | High | Future sovereignty option |

## Recommended Architecture For This Project

### Recommendation

For the first serious version of the control center:

1. Keep the app bound to `127.0.0.1`.
2. Use a local front door only where needed.
3. Support two access modes:
   - same-LAN access on home Wi-Fi
   - Tailscale access when away from home
4. Add Cloudflare Tunnel only if you later decide you need browser-only access without requiring the Tailscale app.

### Why this is the right default

- Fastest route to “works on my phone”
- Free
- Minimal attack surface
- Plays nicely with the machine’s existing setup
- Avoids making the control center a public website before it needs to be one

### Machine-specific implementation bias

Because Apache is already active on `80`, I would avoid casually adding another front-door proxy on the same port unless there is a clear reason. For a first version, the cleanest networking model is:

- app stays loopback-only
- Tailscale reaches it directly or via `tailscale serve`
- any LAN exposure is deliberate rather than accidental

If later you want one polished URL and centralized auth, then decide whether Apache should stay the front door or be replaced.

## Security Notes

### The biggest risk is accidental overexposure

This machine already demonstrates the pattern:

- Apache on `*:80`
- Python server on `0.0.0.0:8000`

That means a new service listening on all interfaces can become reachable much more broadly than intended.

### Security rules I would enforce

1. Bind the control-center app to `127.0.0.1` by default.
2. Expose it through exactly one chosen path.
3. Prefer private-network exposure over public internet exposure.
4. Add auth before exposing anything beyond localhost.
5. Avoid router port-forwarding unless you intentionally want a public service.
6. Treat session/process visibility as sensitive data.
7. Log access if the UI ever gains control actions.
8. Re-check exposure with `ss -tulpn` and test from LAN and tailnet after setup.

### About HTTPS

- On pure home LAN, plain HTTP is often acceptable if the Wi-Fi is trusted and the data is low-risk, but that is a judgment call.
- On tailnet access, Tailscale significantly reduces exposure and `tailscale serve` can simplify HTTPS inside the tailnet.
- On public exposure, use HTTPS and identity gating, no exceptions.

### About auth

Do not assume network location is forever-sufficient auth. For read-only monitoring on a single-user tailnet, network-level trust may be enough initially. For anything multi-user or mutating, put real app/proxy auth in front.

## Bottom Line

If the question is “what is the best free way to make this local control center usable from a phone?”, the answer is:

- **On home Wi-Fi:** local LAN access
- **Away from home:** Tailscale
- **Only if public browser access is required:** Cloudflare Tunnel + Access

Reverse proxies are useful, but they are part of the plumbing, not the actual answer. Headscale is interesting, but it is a second-phase sovereignty move, not the shortest path to value.

## Sources

### Local machine inspection

- `tailscale version`
- `tailscale status`
- `tailscale serve --help`
- `tailscale funnel --help`
- `ss -tulpn`
- `ip addr show`
- `ip route`
- `systemctl is-active apache2`
- `apache2ctl -S`
- `curl -I http://127.0.0.1/`
- `curl -I http://10.0.0.131/`
- `curl -I http://100.111.168.229/`
- `curl -I http://127.0.0.1:8000/`
- `curl -I http://10.0.0.131:8000/`

### Vendor docs and pricing pages

- Tailscale pricing: https://tailscale.com/pricing
- Tailscale pricing FAQ: https://tailscale.com/kb/1251/pricing-faq
- Tailscale free plans: https://tailscale.com/kb/1154/free-plans-discounts/
- Tailscale Funnel: https://tailscale.com/docs/features/tailscale-funnel
- Tailscale MagicDNS: https://tailscale.com/docs/features/magicdns
- Cloudflare Tunnel docs: https://developers.cloudflare.com/tunnel/
- Cloudflare self-hosted app publishing: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/
- Cloudflare Quick Tunnels / TryCloudflare: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/
- Cloudflare Tunnel product page: https://www.cloudflare.com/products/tunnel/
- Cloudflare Access product page: https://www.cloudflare.com/zero-trust/products/access/
- ZeroTier pricing: https://www.zerotier.com/pricing/
- ZeroTier pricing docs: https://docs.zerotier.com/pricing
- ZeroTier getting started: https://docs.zerotier.com/start/
- Headscale repo: https://github.com/juanfont/headscale
- Headscale official install docs: https://headscale.net/stable/setup/install/official/

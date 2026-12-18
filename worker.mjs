export default {
  fetch(request) {
    if (new URL(request.url).pathname !== '/api/ip') {
      return new Response('Not found', { status: 404 })
    }
    const ip = request.headers.get('CF-Connecting-IP')
    const { city, region, country, asOrganization, asn, httpProtocol, tlsVersion } = request.cf ?? {}
    const location = [...new Set([city, region, country].filter(Boolean))].join(', ')
    const network = [asOrganization, asn && `AS${asn}`].filter(Boolean).join(' · ')
    return Response.json({ ip, location, network, httpProtocol, tlsVersion }, {
      status: ip ? 200 : 503,
      headers: { 'Cache-Control': 'private, no-store' }
    })
  }
}

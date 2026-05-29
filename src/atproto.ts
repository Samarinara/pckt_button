const PLC_DIRECTORY = 'https://plc.directory'
const BSKY_SOCIAL = 'https://bsky.social'

export interface Publication {
  url: string
  name: string
}

export interface DocumentRecord {
  title: string
  path: string
  publishedAt: string
  description?: string
}

export async function resolveHandle(handle: string): Promise<string> {
  const url = `${BSKY_SOCIAL}/xrpc/com.atproto.identity.resolveHandle?handle=${encodeURIComponent(handle)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not resolve handle: ${handle}`)
  const data = await res.json() as { did: string }
  return data.did
}

async function resolvePds(did: string): Promise<string> {
  const res = await fetch(`${PLC_DIRECTORY}/${did}`)
  if (!res.ok) throw new Error(`Could not resolve DID: ${did}`)
  const doc = await res.json() as {
    service?: { id: string; type: string; serviceEndpoint: string }[]
  }
  const pds = doc.service?.find(s => s.type === 'AtprotoPersonalDataServer')
  if (!pds) throw new Error(`No PDS found for DID: ${did}`)
  return pds.serviceEndpoint.replace(/\/+$/, '')
}

async function getFirstPublication(
  pds: string, did: string
): Promise<{ url: string; name: string; rkey: string }> {
  const recordsRes = await fetch(
    `${pds}/xrpc/com.atproto.repo.listRecords?repo=${encodeURIComponent(did)}&collection=site.standard.publication&limit=1`
  )
  if (!recordsRes.ok) throw new Error('Could not list publication records')
  const recordsData = await recordsRes.json() as {
    records: { uri: string; value: { url: string; name: string } }[]
  }
  if (!recordsData.records?.length) throw new Error('No publication record found')
  const rkey = recordsData.records[0].uri.split('/').pop()!
  return { ...recordsData.records[0].value, rkey }
}

export async function resolveBlogUrl(blogUrl: string): Promise<{ did: string; pds: string }> {
  const hostname = new URL(blogUrl).hostname

  const possibleHandles = [
    hostname,
    ...hostname.startsWith('www.') ? [hostname.slice(4)] : [],
  ]

  if (hostname.endsWith('.pckt.blog') || hostname.endsWith('.pckt.cafe')) {
    const sub = hostname.split('.')[0]
    possibleHandles.push(`${sub}.bsky.social`, `${sub}.pckt.cafe`)
  }

  for (const h of possibleHandles) {
    try {
      const did = await resolveHandle(h)
      const pds = await resolvePds(did)
      return { did, pds }
    } catch { }
  }

  throw new Error(
    `Could not resolve blog URL "${blogUrl}". ` +
    `Try using the handle attribute instead (e.g. handle="user.bsky.social")`
  )
}

export async function getPublicationByHandle(handle: string): Promise<Publication & { did: string; pds: string }> {
  const did = await resolveHandle(handle)
  const pds = await resolvePds(did)
  const pub = await getFirstPublication(pds, did)
  return { url: pub.url, name: pub.name, did, pds }
}

export async function getPublicationByBlogUrl(blogUrl: string): Promise<Publication & { did: string; pds: string }> {
  const { did, pds } = await resolveBlogUrl(blogUrl)
  const pub = await getFirstPublication(pds, did)
  return { url: pub.url, name: pub.name, did, pds }
}

export async function getRecentPost(
  pds: string,
  did: string
): Promise<DocumentRecord | null> {
  const url = `${pds}/xrpc/com.atproto.repo.listRecords?repo=${encodeURIComponent(did)}&collection=site.standard.document&limit=1&reverse=true`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json() as {
    records: { value: DocumentRecord }[]
  }
  if (!data.records?.length) return null
  const doc = data.records[0].value
  return {
    title: doc.title,
    path: doc.path || '/',
    publishedAt: doc.publishedAt,
    description: doc.description,
  }
}

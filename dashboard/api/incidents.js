// Vercel project root is dashboard/. Keep the static deployment queryable.
const records = require('../data/incidents.json').slice().sort((a,b) =>
  b.incident_date.localeCompare(a.incident_date) || a.id-b.id)
const lower = value => String(value ?? '').toLowerCase()
module.exports = (req,res) => {
  if (!['GET','HEAD'].includes(req.method)) {
    res.setHeader('Allow','GET, HEAD')
    return res.status(405).end()
  }
  const {country,type,year,actor,attribution_status,q,limit,offset} = req.query
  const invalid = (value,min,max) => value !== undefined &&
    (!/^\d+$/.test(value) || +value<min || +value>max)
  if (Object.values(req.query).some(v=>typeof v!=='string'||v.length>250) ||
      invalid(year,1000,9999)||invalid(offset,0,1e7)||invalid(limit,1,5000))
    return res.status(422).json({detail:'Invalid incident filter'})
  const matches = records.filter(i=>
    (!country || lower(i.target_country)===lower(country)) &&
    (!type || lower(i.incident_type)===lower(type)) &&
    (!year || i.incident_date.slice(0,4)===year) &&
    (!actor || lower(i.attributed_actor).includes(lower(actor))) &&
    (!attribution_status || lower(i.attribution_status)===lower(attribution_status)) &&
    (!q || lower([i.title,i.target_organisation,i.target_country,i.attributed_actor,i.summary].join(' ')).includes(lower(q))))
  const start = Number(offset||0)
  res.setHeader('X-Total-Count',String(matches.length))
  res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=600')
  return res.status(200).json(matches.slice(start,start+Number(limit||records.length)))
}

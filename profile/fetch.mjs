import fs from 'node:fs'
const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log('No token. Keeping local data or using labelled samples.')
  process.exit(0)
}
const {username} = JSON.parse(fs.readFileSync('profile/config.json'))
const query = `query($login:String!, $cursor:String){
 user(login:$login){
  followers{totalCount}
  contributionsCollection{
   totalCommitContributions totalPullRequestContributions totalIssueContributions
   contributionCalendar{weeks{contributionDays{date contributionCount}}}
  }
  repositories(first:50, after:$cursor, privacy:PUBLIC, ownerAffiliations:[OWNER], isFork:false){
   pageInfo{endCursor hasNextPage}
   nodes{stargazerCount languages(first:100){edges{size node{name}}}}
  }
 }
}`
let cursor = null, user
const repos = []
do {
  const res = await fetch('https://api.github.com/graphql',{method:'POST',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({query,variables:{login:username,cursor}})})
  if (!res.ok) throw Error('GitHub HTTP '+res.status)
  const {data,errors} = await res.json()
  if (errors) throw Error(JSON.stringify(errors))
  user = data.user
  const {nodes,pageInfo} = user.repositories
  repos.push(...nodes)
  cursor = pageInfo.hasNextPage ? pageInfo.endCursor : null
} while (cursor)
const c = user.contributionsCollection
const languages = {}
for (const repo of repos) for (const {size,node} of repo.languages.edges)
  languages[node.name] = (languages[node.name] || 0) + size
const result = {
  stats:[c.totalCommitContributions,c.totalPullRequestContributions,c.totalIssueContributions,
    repos.reduce((n,r)=>n+r.stargazerCount,0),repos.length],
  followers:user.followers.totalCount, languages,
  days:c.contributionCalendar.weeks.flatMap(w=>w.contributionDays)
}
fs.mkdirSync('profile/data',{recursive:true})
fs.writeFileSync('profile/data/github.json',JSON.stringify(result))


# Lists every repo with the size of its README, its pictures and what is missing. repos.sh [folder for the JSON]
cd "${1:-$(mktemp -d)}"
for i in 1 2 3 4; do gh api graphql --paginate -f query='query($endCursor:String){user(login:"nonee01"){repositories(first:50,after:$endCursor,ownerAffiliations:OWNER){pageInfo{hasNextPage endCursor} nodes{name visibility diskUsage description homepageUrl primaryLanguage{name} defaultBranchRef{name} readme:object(expression:"HEAD:README.md"){... on Blob{text byteSize}} root:object(expression:"HEAD:"){... on Tree{entries{name type}}}}}}}' > all.json 2>err.txt && break; sleep 3; done
python3 - <<'P'
import json,re
d=json.JSONDecoder(); s=open('all.json').read(); i=0; n=[]
while i<len(s):
    if s[i].isspace(): i+=1; continue
    o,i=d.raw_decode(s,i); n+=o['data']['user']['repositories']['nodes']
json.dump(n,open('repos.json','w'))
for r in sorted(n,key=lambda r:(r['visibility']!='PUBLIC',r['name'].lower())):
    t=(r['readme'] or {}).get('text') or ''; e=[x['name'] for x in (r['root'] or {}).get('entries',[])]
    print(r['visibility'][:4],r['name'],f"{r['diskUsage']}K",(r['primaryLanguage'] or {}).get('name','-'),f"readme={len(t)}",f"pics={len(re.findall(r'!\[|<img|<video',t))}",'media' if 'media' in e else '', '' if e else 'EMPTY','' if r['description'] else 'nodesc',sep=' ')
P

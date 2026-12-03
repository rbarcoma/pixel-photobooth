import {readFile} from 'node:fs/promises';
import {publicPolicySchema} from './policy-config.js';

const config=JSON.parse(await readFile(new URL('../src/config/publicSite.json',import.meta.url),'utf8'));
const result=publicPolicySchema.safeParse(config);
if(!result.success){
 console.error('Public policy setup is incomplete. Update src/config/publicSite.json before building for publication:');
 for(const issue of result.error.issues)console.error(`- ${issue.path.join('.')}: ${issue.message}`);
 process.exitCode=1;
}else console.log('PASS: public policies have operator details, a contact channel and a valid revision date.');

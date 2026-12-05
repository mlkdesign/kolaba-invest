// Development-only accessibility audit, enabled with ?a11y=1. Never included in the deployed bundle.
import axe from 'axe-core';
setTimeout(async()=>{
 const result=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}});
 console.info('SURVEY_A11Y',JSON.stringify(result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>n.target)}))));
},1000);

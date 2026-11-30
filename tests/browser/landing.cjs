async page => {
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:1440,height:1100});
 await page.goto('http://127.0.0.1:3100/');
 await page.getByRole('heading',{name:'Know where you stand. Decide what comes next.',exact:true}).waitFor();
 await page.getByRole('tab',{name:'Your peer landscape',exact:true}).click();
 await page.getByRole('tabpanel',{name:'Your peer landscape',exact:true}).waitFor();
 await page.getByRole('tab',{name:'Your peer landscape',exact:true}).press('ArrowRight');
 if(await page.getByRole('tab',{name:'The leadership story',exact:true}).getAttribute('aria-selected')!=='true')throw Error('Keyboard tab navigation failed');
 await page.getByRole('tab',{name:'The bigger picture',exact:true}).click();
 await page.getByText('Can I try it without an account?',{exact:true}).click();
 await page.getByText(/Demo changes are temporary and do not overwrite/).waitFor();
 await page.getByText('Can I try it without an account?',{exact:true}).click();
 const saved=await page.evaluate(()=>localStorage.getItem('ranklens.v2.workspace'));
 await page.getByRole('link',{name:'Try the live demo',exact:true}).first().click();
 await page.getByRole('region',{name:'Sample demo workspace',exact:true}).waitFor();
 if(await page.getByRole('combobox',{name:'Selected institution',exact:true}).inputValue()!=='aus')throw Error('Demo entry did not initialize scenario');
 if(await page.evaluate(()=>localStorage.getItem('ranklens.v2.workspace'))!==saved)throw Error('Landing demo changed saved data');
 await page.getByRole('button',{name:'Exit demo',exact:true}).click();
 await page.getByRole('link',{name:'RankLens home',exact:true}).click();
 await page.getByRole('heading',{name:'Know where you stand. Decide what comes next.',exact:true}).waitFor();
 await page.getByRole('link',{name:'Choose your university',exact:true}).click();
 if(!page.url().includes('/workspace/'))throw Error('Workspace CTA is broken');
 await page.getByRole('link',{name:'RankLens home',exact:true}).click();
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:1000});
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Page overflow at '+width);
 }
 await page.screenshot({path:'output/landing-desktop.png',fullPage:true,animations:'disabled'});
 await page.setViewportSize({width:1440,height:1400});
 await page.screenshot({path:'output/landing-hero.png',animations:'disabled'});
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Open website menu',exact:true}).click();
 await page.getByRole('navigation',{name:'Website navigation',exact:true}).getByRole('link',{name:'Product',exact:true}).click();
 if(await page.getByRole('button',{name:'Open website menu',exact:true}).getAttribute('aria-expanded')!=='false')throw Error('Mobile menu did not close');
 await page.screenshot({path:'output/landing-mobile.png',fullPage:true,animations:'disabled'});
 await page.emulateMedia({reducedMotion:'reduce'});
 if(errors.length)throw Error(errors.join('\n'));
 console.log('PASS landing: 4 viewport widths, previews and keyboard tabs, FAQ, mobile menu, setup/demo routes, demo persistence isolation, zero hydration/runtime errors.');
}

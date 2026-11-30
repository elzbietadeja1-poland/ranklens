async page => {
 const errors=[];
 page.on('pageerror', e=>errors.push(e.message));
 await page.setViewportSize({width:1440,height:1000});
 await page.goto('http://127.0.0.1:3100/workspace/');
 await page.getByRole('heading').first().waitFor();
 if(await page.getByRole('combobox',{name:'Your university',exact:true}).count()) {
   await page.getByRole('combobox',{name:'Your university',exact:true}).selectOption({label:'American University of Sharjah'});
   await page.getByRole('combobox',{name:'Your role',exact:true}).selectOption('rep');
   await page.getByRole('button',{name:'Open workspace',exact:true}).click();
 }
 await page.getByRole('heading',{name:'Overview',exact:true}).waitFor();
 await page.screenshot({path:'output/overview-desktop.png',fullPage:true,animations:'disabled'});
 for(const name of ['Historical trends','Peer benchmarking','Leadership brief','Strategic targets','Data & methodology','Issues & requests','Workspace settings']) {
   await page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
   await page.getByRole('heading',{name,exact:true}).waitFor();
 }
 await page.getByRole('button',{name:'Export workspace backup'}).waitFor();
 await page.getByRole('navigation').getByRole('button',{name:'Strategic targets',exact:true}).click();
 await page.getByRole('button',{name:'Save target',exact:true}).click();
 await page.getByText('Top 200 by QS 2030',{exact:true}).waitFor();
 await page.getByRole('navigation').getByRole('button',{name:'Overview',exact:true}).click();
 await page.getByRole('combobox',{name:'Ranking edition',exact:true}).selectOption('2025');
 await page.getByRole('combobox',{name:'Selected institution',exact:true}).selectOption({label:'University of Dubai'});
 await page.getByRole('navigation').getByRole('button',{name:'Data & methodology',exact:true}).click();
 if(await page.getByRole('button',{name:'Save internal figures',exact:true}).count()) throw Error('Representative can edit another institution');
 await page.getByRole('navigation').getByRole('button',{name:'Overview',exact:true}).click();
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'output/overview-mobile.png',fullPage:true,animations:'disabled'});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
 if(overflow) throw Error('Page overflows mobile viewport');
 await page.getByRole('button',{name:'Toggle navigation',exact:true}).click();
 await page.getByRole('navigation').getByRole('button',{name:'Peer benchmarking',exact:true}).click();
 await page.getByRole('heading',{name:'Peer benchmarking',exact:true}).waitFor();
 await page.setViewportSize({width:1440,height:1000});
 await page.getByRole('button',{name:/Institutional representative Demo workspace/}).click();
 await page.getByRole('combobox',{name:'Your university',exact:true}).selectOption({label:'American University of Sharjah'});
 await page.getByRole('combobox',{name:'Your role',exact:true}).selectOption('student');
 await page.getByRole('button',{name:'Open workspace',exact:true}).click();
 if(!await page.getByRole('button',{name:'Export CSV',exact:true}).isDisabled()) throw Error('Student export should be disabled');
 if(await page.getByRole('navigation').getByRole('button',{name:'Leadership brief',exact:true}).count()) throw Error('Student can open leadership brief');
 if(errors.length) throw Error(errors.join('\n'));
 await page.getByRole('button',{name:/Student Demo workspace/}).click();
 await page.getByRole('combobox',{name:'Your university',exact:true}).selectOption({label:'American University of Sharjah'});
 await page.getByRole('combobox',{name:'Your role',exact:true}).selectOption('rep');
 await page.getByRole('button',{name:'Open workspace',exact:true}).click();
 await page.getByRole('navigation').getByRole('button',{name:'Overview',exact:true}).click();
 await page.getByRole('combobox',{name:'Ranking edition',exact:true}).selectOption('2027');
 console.log('PASS: 8 views, target save, tenant edit scope, mobile overflow/navigation, student limits, zero runtime errors.');
}

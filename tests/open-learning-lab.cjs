'use strict';
module.exports=async function openLearningLab(page,act=el=>el.click()){
 const tools=page.locator('#phoneControls'),learning=page.locator('#learningSection > .sectionToggle');
 if(!await page.locator('body').evaluate(e=>e.classList.contains('phone-controls-open')))await act(tools);
 if(await learning.getAttribute('aria-expanded')!=='true')await act(learning);
 await act(page.locator('#panel #learningLabTools'));
 await page.locator('#drillLessonPreview[data-screen="hub"]').waitFor();
};

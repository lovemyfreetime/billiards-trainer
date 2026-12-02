'use strict';
module.exports=async function openLearningLab(page,act=el=>el.click()){
 const toggle=page.locator('#btZenLauncher .experience-toggle');
 const shortcut=page.locator('#btZenLauncher #learningPracticeDrills');
 if(!await shortcut.isVisible())await act(toggle);
 await act(shortcut);
 await page.locator('#drillLessonPreview[data-screen="hub"]').waitFor();
};

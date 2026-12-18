(() => {
  const roots = document.querySelectorAll('#equipment,#codex,#draw-album,#achievements,#stages,#leaderboard,#costume-shop,#lucky-draw');
  for (const root of roots) {
    const hint = document.createElement('span');
    hint.className = 'more-below';
    hint.textContent = '아래에 더 있어요 ↓';
    hint.hidden = true;
    root.append(hint);
    let frame = 0;
    function refresh() {
      frame = 0;
      const containers = root.querySelectorAll('.big-board,.codex-board,.album-dialog,#gear-content,.gear-bag-layout>div,.gear-detail-scroll,#codex-tabs,#achievement-list,#album-pages,#codex-details,#stage-options,.draw-board,.nemo-shop-board,.nemo-shop-grid,.nemo-leaderboard-board,.gear-forge-board,#draw-reward');
      hint.hidden = ![root,...containers].some(el => el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight - el.clientHeight - el.scrollTop > 6);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(refresh);
    }
    root.addEventListener('scroll', schedule, true);
    root.addEventListener('load', schedule, true);
    new ResizeObserver(schedule).observe(root);
    new MutationObserver(records => {
      if (records.some(r => r.target !== hint)) schedule();
    }).observe(root, {subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
  }
})();

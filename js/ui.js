const $=s=>document.querySelector(s)
for(const [key,label] of Object.entries({'W A S D':'Движение','Мышь':'Обзор','Shift':'Бег','Пробел':'Прыжок','ЛКМ':'Стрельба','R':'Перезарядка','Esc':'Пауза'})){
  $('#keys').insertAdjacentHTML('beforeend','<div><kbd>'+key+'</kbd>'+label+'</div>')
}
if(!matchMedia('(pointer:coarse) and (hover:none)').matches){
  try{
    const {connect}=await import('./main.js')
    let record=0
    const key='jungle.best.v1'
    try{record=Number(localStorage.getItem(key))||0}catch{}
    const game=connect((state,battle)=>{
      $('#result').hidden=state!=='over'
      if(state==='over'){
        record=Math.max(record,battle.score)
        try{localStorage.setItem(key,String(record))}catch{}
        $('#total').textContent=battle.score
        $('#best').textContent=record
        $('#lastWave').textContent=battle.wave
      }
      document.querySelector('#hud').hidden=state!=='playing'
      $('main').hidden=state!=='menu'
      $('aside').hidden=state!=='paused'
      $('output').hidden=true
    })
    $('#start').textContent='Войти на арену'
    $('#start').disabled=false
    $('#start').onclick=$('#resume').onclick=document.querySelector('#again').onclick=async()=>{
      try{await game.play()}catch{
        $('output').hidden=false
        $('output').textContent='Браузер не захватил мышь. Нажми кнопку ещё раз.'
      }
    }
    $('#back').onclick=game.menu
  }catch(error){
    console.error(error)
    $('#start').textContent='Ошибка загрузки. Проверьте интернет и WebGL.'
  }
}





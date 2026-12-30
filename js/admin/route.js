let ADM=false;
function route(){const on=location.hash==='#admin';document.getElementById('adm').classList.toggle('open',on);document.body.classList.toggle('admo',on);if(on&&!ADM){ADM=true;startAdmin()}}
addEventListener('hashchange',route);route();

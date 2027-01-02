/* 이 영상의 장면들. 연출표(plan.json)의 장면 id 마다 scene 하나.
   t = 원음 시각. s.a 시작, s.b 끝, s.o 퇴장(1→0), s.w('낱말') = 이 장면에서 그 말이 나오는 시각 */
scene('hook',(t,s)=>{
  who(360,GY,40*pop(t,s.a)*s.o,{talk:1});
});

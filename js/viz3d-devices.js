'use strict';
/* NetWiz v5 GĐ6 — Tab "Thiết bị mạng 3D": Router, Switch, Server, PC, Firewall, Access Point */
const V3_DEV={};
const V3D_ICON={router:'Router',switch:'Switch',server:'Server',pc:'Máy tính (PC)',firewall:'Firewall',ap:'Access Point'};
(function(){
const C=()=>V3.C;
const M=(c,m,r,e)=>V3.mat(c,m,r,e);
function ports(g,n,x0,dx,y,z,partId,mat,ledMat,rows=1,dy=.14){
  const grp=V3.part(partId);
  for(let r=0;r<rows;r++)for(let i=0;i<n;i++){
    const p=V3.box(.17,.12,.06,V3.mat(0x0b0e15,.2,.8),x0+i*dx,y-r*dy,z);
    const jack=V3.box(.12,.07,.03,V3.mat(0xd9a441,.9,.3),x0+i*dx,y-r*dy-.01,z+.015);
    const l1=V3.box(.025,.025,.012,V3.led(ledMat||0x22c55e),x0+i*dx-.05,y-r*dy+.085,z+.032);l1.userData.led=1;
    grp.add(p,jack,l1);
  }
  g.add(grp);return grp;
}
function vents(g,w,d,y,partId,n=14){
  const grp=V3.part(partId);const m=V3.mat(0x0b0e15,.1,.9);
  for(let i=0;i<n;i++)grp.add(V3.box(.04,.012,d,m,-w/2+.25+i*((w-.5)/(n-1)),y,0));
  g.add(grp);return grp;
}
/* ---------- Router ---------- */
V3_DEV.router=()=>{
  const g=new THREE.Group(),c=C();
  const body=V3.part('body',V3.rbox(4.2,.55,2.2,.18,M(c.white,.15,.35)));g.add(body);
  const top=V3.box(3.9,.02,1.9,M(0x1d4ed8,.4,.3),0,.285,0);top.add(new THREE.Mesh(new THREE.CircleGeometry(.0001)));body.add(top);
  const logo=V3.cyl(.25,.25,.03,V3.mat(c.blue,.5,.25),32);logo.position.set(-1.35,.31,.1);body.add(logo);
  const logoDot=V3.cyl(.09,.09,.04,V3.mat(c.white,.2,.3),24);logoDot.position.set(-1.35,.32,.1);body.add(logoDot);
  const ant=V3.part('antenna');
  [-1.7,1.7].forEach(x=>{
    const base=V3.cyl(.12,.14,.14,M(c.dark,.5,.4));base.position.set(x,.35,-.85);
    const rod=V3.rbox(.16,2.0,.07,.03,M(c.graphite,.4,.45));rod.rotation.x=0;rod.position.set(x,1.35,-.85);rod.rotation.set(0,0,0);
    rod.rotation.x=0;ant.add(base);
    const bar=new THREE.Mesh(new THREE.BoxGeometry(.13,1.9,.06),M(c.graphite,.4,.45));bar.position.set(x,1.3,-.85);ant.add(bar);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.07,12,12),M(c.graphite,.4,.45));tip.position.set(x,2.25,-.85);ant.add(tip);
  });g.add(ant);
  // khe tản nhiệt trên nóc
  const vt=V3.part('vents');for(let i=0;i<12;i++)vt.add(V3.box(.05,.015,1.5,M(0x0b0e15,.1,.9),.35+i*.13,.3,-.15));g.add(vt);
  // mặt trước: dải panel tối, đèn LED lớn, nút nguồn/WPS, cổng USB
  const panel=V3.box(4.0,.36,.05,M(c.graphite,.5,.45),0,0,1.16);body.add(panel);
  const leds=V3.part('leds');
  [c.green,c.green,c.blue,c.amber,c.green].forEach((col,i)=>{const l=V3.box(.13,.13,.06,V3.led(col),-.55+i*.3,.02,1.2);l.userData.led=1;leds.add(l);
    leds.add(V3.box(.16,.025,.01,M(c.silver,.3,.6),-.55+i*.3,-.12,1.19))});
  const pbtn=V3.cyl(.09,.09,.05,V3.led(c.green),18);pbtn.rotation.x=Math.PI/2;pbtn.position.set(1.55,.02,1.2);pbtn.userData.led=1;leds.add(pbtn);
  const wps=V3.cyl(.07,.07,.05,M(c.silver,.7,.35),18);wps.rotation.x=Math.PI/2;wps.position.set(1.85,.02,1.2);leds.add(wps);
  leds.add(V3.box(.34,.14,.06,M(0x0b0e15,.2,.8),-1.55,0,1.19),V3.box(.24,.07,.04,M(c.blue,.5,.4),-1.55,-.01,1.22));
  g.add(leds);
  // cổng sau: WAN xanh + 4 LAN vàng, mặt cổng hướng ra sau (-z)
  const wan=V3.part('wan');
  wan.add(V3.box(.42,.26,.08,M(0x0b0e15,.2,.8),1.45,0,-1.12),V3.box(.3,.16,.04,M(c.blue,.6,.3),1.45,-.01,-1.17));
  const wl=V3.box(.05,.04,.02,V3.led(c.green),1.28,.17,-1.15);wl.userData.led=1;wan.add(wl);g.add(wan);
  const lan=V3.part('lan');
  for(let i=0;i<4;i++){const x=-1.45+i*.58;
    lan.add(V3.box(.42,.26,.08,M(0x0b0e15,.2,.8),x,0,-1.12),V3.box(.3,.16,.04,M(0xf5c542,.5,.4),x,-.01,-1.17));
    const l=V3.box(.05,.04,.02,V3.led(c.green),x-.13,.17,-1.15);l.userData.led=1;lan.add(l)}
  g.add(lan);
  const pw=V3.part('power',V3.cyl(.1,.1,.12,M(c.dark,.4,.5)));pw.children[0].rotation.x=Math.PI/2;pw.children[0].position.set(-1.9,.0,-1.12);g.add(pw);
  const base=V3.part('feet');[[-1.8,-.9],[1.8,-.9],[-1.8,.9],[1.8,.9]].forEach(([x,z])=>{const f=V3.cyl(.14,.16,.07,M(c.dark,.1,.9));f.position.set(x,-.31,z);base.add(f)});g.add(base);
  g.position.y=0;
  return {group:g,y:-.38,
    parts:{
      body:['Thân thiết bị (vỏ)','Chứa bo mạch chính, CPU, RAM, bộ nhớ flash lưu hệ điều hành và cấu hình. Router có nhiệm vụ nối các mạng khác nhau và chọn đường đi (định tuyến) cho gói tin ở Tầng 3.'],
      antenna:['Ăng-ten Wi-Fi','Phát và thu sóng vô tuyến để cung cấp Wi-Fi cho thiết bị không dây. Router gia đình thường tích hợp thêm chức năng Access Point.'],
      leds:['Đèn trạng thái (LED)','Cho biết nguồn, kết nối Internet, Wi-Fi và hoạt động của cổng. Giúp chẩn đoán nhanh sự cố vật lý.'],
      wan:['Cổng WAN','Cổng nối ra mạng ngoài (ISP/Internet). Cổng này nhận địa chỉ IP công cộng và là biên giữa mạng nội bộ với Internet.'],
      lan:['Các cổng LAN','Nối với switch hoặc máy tính trong mạng nội bộ, cùng thuộc một mạng (subnet). Router làm cổng mặc định (default gateway) cho các máy này.'],
      power:['Ngõ nguồn','Cấp điện DC cho thiết bị thông qua adapter.'],
      vents:['Khe tản nhiệt','Thoát nhiệt cho chip xử lý và chip Wi-Fi bên trong vỏ.'],
      feet:['Chân đế cao su','Chống trượt và tạo khe thoáng khí bên dưới.']
    },
    explode:{antenna:[0,.9,0],leds:[0,.6,1.2],wan:[0,0,-1.4],lan:[0,0,-1.4],power:[-.6,0,-1.1],vents:[0,.7,0],feet:[0,-.7,0],body:[0,0,0]},
    pins:{antenna:[1.7,2.3,-.85],leds:[.05,.42,1.25],wan:[1.45,.42,-1.25],lan:[-.55,.42,-1.25],body:[-1.35,.5,.1]},
    camera:{pos:[5.2,3.6,6.2],target:[0,.7,0]}
  };
};
/* ---------- Switch (24 cổng, tai gá rack) ---------- */
V3_DEV.switch=()=>{
  const g=new THREE.Group(),c=C();
  const body=V3.part('body',V3.rbox(5.4,.5,2.3,.06,M(c.silver,.75,.35)));g.add(body);
  const face=V3.box(5.0,.38,.05,M(c.graphite,.6,.4),0,0,1.17);body.add(face);
  const ears=V3.part('ears');[-1,1].forEach(s=>{ears.add(V3.box(.32,.5,.06,M(c.silver,.8,.3),s*2.85,0,1.12));[-.14,.14].forEach(y=>{const sc=V3.cyl(.03,.03,.02,M(c.dark,.7,.3),10);sc.rotation.x=Math.PI/2;sc.position.set(s*2.85,y,1.16);ears.add(sc)})});g.add(ears);
  const pr=V3.part('ports');
  for(let r=0;r<2;r++)for(let i=0;i<12;i++){
    const x=-2.18+i*.34-(i>=6?0:0)+(i>=6?.12:0),y=.08-r*.2;
    pr.add(V3.box(.2,.14,.04,V3.mat(0x07090d,.2,.9),x,y,1.2),V3.box(.14,.08,.03,V3.mat(0xd9a441,.9,.3),x,y-.01,1.215));
    const l=V3.box(.04,.025,.012,V3.led((i+r)%5===0?c.amber:c.green),x,y+.095,1.215);l.userData.led=1;pr.add(l);
  }
  g.add(pr);
  const up=V3.part('uplink');[0,1].forEach(i=>{up.add(V3.box(.22,.14,.04,M(0x07090d,.2,.9),2.45,.09-i*.2,1.2),V3.box(.15,.08,.03,M(c.blue,.6,.3),2.45,.085-i*.2,1.215))});g.add(up);
  const con=V3.part('console',V3.box(.2,.1,.04,M(0x07090d,.2,.9),-2.45,.04,1.2),V3.box(.09,.05,.03,M(c.cyan,.5,.4),-2.45,.04,1.215));g.add(con);
  const sys=V3.part('status');[c.green,c.green,c.amber].forEach((col,i)=>{const l=V3.cyl(.035,.035,.02,V3.led(col),12);l.rotation.x=Math.PI/2;l.position.set(-2.45,-.12-i*.0,1.21);l.position.x=-2.55+i*.1;l.position.y=-.1;l.userData.led=1;sys.add(l)});g.add(sys);
  g.add(vents(new THREE.Group(),0,0,0,'x',0));
  const vt=V3.part('vents');const vm=M(0x0b0e15,.1,.9);for(let i=0;i<16;i++)vt.add(V3.box(.05,.012,1.6,vm,-2.2+i*.29,.255,-.1));g.add(vt);
  const fan=V3.part('fan');[-1.6,1.6].forEach(x=>{const f=V3.cyl(.34,.34,.03,M(c.dark,.4,.5),24);f.rotation.x=Math.PI/2;f.position.set(x,0,-1.16);fan.add(f);for(let k=0;k<5;k++){const b=V3.box(.28,.02,.06,M(c.graphite,.3,.6));b.position.set(x,0,-1.18);b.rotation.z=k*Math.PI*2/5;fan.add(b)}});g.add(fan);
  return {group:g,y:-.3,
    parts:{
      body:['Khung switch (1U)','Chuẩn 19 inch, cao 1U để lắp vào tủ rack. Bên trong có chip ASIC chuyển mạch và bảng MAC address.'],
      ears:['Tai gá rack','Dùng bắt vít cố định thiết bị vào tủ rack 19 inch trong phòng máy.'],
      ports:['Cổng Ethernet (RJ-45)','Nối máy tính, AP, server. Switch học địa chỉ MAC nguồn của khung và chỉ chuyển khung đến đúng cổng đích (Tầng 2), nên mỗi cổng là một miền xung đột riêng.'],
      uplink:['Cổng Uplink','Cổng tốc độ cao nối lên switch lõi hoặc router. Thường là SFP/SFP+ hoặc Gigabit.'],
      console:['Cổng Console','Cổng quản trị trực tiếp bằng cáp console để cấu hình lần đầu hoặc khi mất kết nối mạng.'],
      status:['Đèn hệ thống','Báo nguồn (PWR), trạng thái hệ thống (SYS) và cảnh báo lỗi.'],
      vents:['Khe thoát nhiệt','Luồng khí làm mát cho chip chuyển mạch.'],
      fan:['Quạt tản nhiệt','Hút khí làm mát. Switch cỡ nhỏ có thể không quạt (fanless).']
    },
    explode:{ears:[0,0,.9],ports:[0,.0,1.2],uplink:[.5,0,1.5],console:[-.5,0,1.5],status:[-.2,-.5,1.3],vents:[0,.8,0],fan:[0,0,-1.2],body:[0,0,0]},
    pins:{ports:[-.6,.35,1.3],uplink:[2.45,.4,1.3],console:[-2.45,.35,1.3],ears:[2.9,.5,1.1],fan:[1.6,.4,-1.2]},
    camera:{pos:[4.6,3,6.4],target:[0,0,0]}
  };
};
/* ---------- Server (rack 2U, khay ổ cứng) ---------- */
V3_DEV.server=()=>{
  const g=new THREE.Group(),c=C();
  const wm=M(c.graphite,.7,.4);
  const body=V3.part('body',V3.box(4.6,.05,3.0,wm,0,-.43,0),V3.box(.05,.9,3.0,wm,-2.3,0,0),V3.box(.05,.9,3.0,wm,2.3,0,0),V3.box(4.6,.9,.05,wm,0,0,-1.5),V3.box(4.6,.9,.05,wm,0,0,1.5));g.add(body);
  const bez=V3.part('bezel',V3.box(4.4,.8,.08,M(c.dark,.6,.35),0,0,1.54));
  const mesh=V3.mat(0x0b0e15,.2,.9);for(let i=0;i<26;i++)bez.add(V3.box(.03,.7,.02,mesh,-1.0+i*.085,0,1.6));
  g.add(bez);
  const bays=V3.part('drives');
  for(let r=0;r<2;r++)for(let i=0;i<4;i++){
    const x=1.15+i*0+0,d=V3.box(.88,.3,.06,M(c.silver,.8,.3),-1.95+i*.0,0,0);
    d.position.set(-1.75+i*0,0,0);
  }
  for(let i=0;i<6;i++){const d=V3.box(.28,.62,.07,M(c.silver,.85,.3),-1.75+i*.33,0,1.6);const h=V3.box(.06,.22,.02,M(c.dark,.4,.5),-1.75+i*.33,.0,1.64);const l=V3.box(.04,.025,.012,V3.led(i===4?c.amber:c.green),-1.75+i*.33,.24,1.64);l.userData.led=1;bays.add(d,h,l)}
  g.add(bays);
  const ctl=V3.part('panel');
  const pb=V3.cyl(.09,.09,.03,V3.led(c.blue),16);pb.rotation.x=Math.PI/2;pb.position.set(1.65,.2,1.6);pb.userData.led=1;ctl.add(pb);
  const usb=V3.box(.2,.07,.05,M(0x07090d,.2,.9),1.65,-.1,1.6);ctl.add(usb);
  const lcd=V3.box(.4,.12,.03,M(0x0a2540,.2,.3,{emissive:0x0a3d6b,emissiveIntensity:.8}),1.0,.0,1.61);lcd.userData.led=1;ctl.add(lcd);g.add(ctl);
  const psu=V3.part('psu');[-1,1].forEach(s=>{psu.add(V3.box(1.2,.62,.06,M(c.dark,.5,.5),s*1.4,0,-1.52),V3.box(.28,.15,.08,M(0x07090d,.2,.9),s*1.15,0,-1.57));const f=V3.cyl(.2,.2,.03,M(c.graphite,.3,.6),20);f.rotation.x=Math.PI/2;f.position.set(s*1.55,0,-1.57);psu.add(f);const l=V3.box(.05,.03,.02,V3.led(c.green),s*1.65,.22,-1.57);l.userData.led=1;psu.add(l)});g.add(psu);
  const nic=V3.part('nic');for(let i=0;i<3;i++)nic.add(V3.box(.28,.16,.06,M(0x07090d,.2,.9),-.2+i*.35,-.15,-1.52),V3.box(.2,.09,.03,M(0xd9a441,.9,.3),-.2+i*.35,-.15,-1.55));g.add(nic);
  const cpu=V3.part('cpu');
  const pcb=V3.box(4.0,.03,2.6,M(c.pcb,.2,.6),0,-.2,0);cpu.add(pcb);
  [-.8,.8].forEach(x=>{const sock=V3.box(.7,.12,.7,M(c.silver,.9,.25),x,-.1,.2);const fins=new THREE.Group();for(let i=0;i<10;i++)fins.add(V3.box(.7,.18,.022,M(0x9fb0c8,.9,.3),x,.03,.2-.3+i*.066));cpu.add(sock,fins)});
  const ram=V3.part('ram');for(let i=0;i<8;i++){const m=V3.box(.04,.24,.9,M(c.green,.2,.5),-1.7+i*.1,-.06,-.5);ram.add(m);ram.add(V3.box(.045,.04,.8,M(0x222,.5,.4),-1.7+i*.1,.03,-.5))}
  cpu.userData.part='cpu';g.add(cpu,ram);
  const lid=V3.part('lid',V3.box(4.6,.03,3.0,M(c.silver,.8,.3),0,.465,0));lid.visible=false;
  g.add(lid);
  return {group:g,y:-.62,scale:1.18,
    parts:{
      body:['Khung server 2U','Server chuẩn rack cao 2U. Thiết kế dự phòng cho nguồn, quạt, ổ đĩa để hoạt động liên tục 24/7.'],
      bezel:['Mặt nạ trước','Lưới thoáng khí hút gió lạnh vào làm mát linh kiện, có khóa chống tháo ổ đĩa.'],
      drives:['Khay ổ cứng (hot-swap)','Chứa ổ HDD/SSD có thể thay nóng khi hệ thống chạy. Thường cấu hình RAID để chịu lỗi.'],
      panel:['Bảng điều khiển','Nút nguồn, cổng USB, màn hình trạng thái hiển thị lỗi phần cứng.'],
      psu:['Nguồn dự phòng (PSU kép)','Hai bộ nguồn: một bộ hỏng, bộ còn lại vẫn cấp điện đủ cho server.'],
      nic:['Card mạng (NIC)','Cổng Ethernet nối vào switch. Server phục vụ dịch vụ như Web, DNS, DHCP, Mail cho các máy khách.'],
      cpu:['CPU + tản nhiệt','Hai bộ xử lý đa nhân cùng tản nhiệt cánh nhôm xử lý các yêu cầu từ máy khách.'],
      ram:['Bộ nhớ RAM','Thanh RAM ECC (có sửa lỗi) lưu tạm dữ liệu và tiến trình đang chạy.']
    },
    explode:{bezel:[0,0,1.6],drives:[0,0,2.0],panel:[0,.0,2.3],psu:[0,0,-1.5],nic:[0,-.4,-1.6],cpu:[0,-.6,0],ram:[0,.9,0],body:[0,0,0]},
    pins:{drives:[-1.0,.5,1.7],psu:[1.4,.5,-1.6],cpu:[-.8,.4,.2],ram:[-1.4,.4,-.5],nic:[.2,-.4,-1.7],bezel:[1.5,.55,1.65]},
    openTop:true,
    camera:{pos:[5.5,4.6,6.4],target:[0,0,0]}
  };
};
/* ---------- PC (case + màn hình) ---------- */
V3_DEV.pc=()=>{
  const g=new THREE.Group(),c=C();
  const tower=new THREE.Group();tower.position.set(2.2,0,0);
  const cm=M(c.graphite,.6,.4);const cs=V3.part('case',V3.box(.05,2.8,2.4,cm,-.66,0,0),V3.box(1.3,.05,2.4,cm,0,1.4,0),V3.box(1.3,.05,2.4,cm,0,-1.4,0),V3.box(1.3,2.8,.05,cm,0,0,-1.2),V3.box(1.3,2.8,.05,cm,0,0,1.2));
  tower.add(cs);
  const glass=V3.part('glass',V3.box(.03,2.5,2.1,M(0x9db8ff,.1,.05,{transparent:true,opacity:.22}),.66,0,0));tower.add(glass);
  const pwr=V3.part('powerbtn',(()=>{const b=V3.cyl(.07,.07,.03,V3.led(c.blue),16);b.rotation.z=Math.PI/2;b.position.set(-.66,.95,.9);b.userData.led=1;return b})(),V3.cyl(.14,.14,.01,M(c.silver,.8,.3),24));tower.add(pwr);pwr.children[1].rotation.z=Math.PI/2;pwr.children[1].position.set(-.66,.95,.9);
  const mb=V3.part('mainboard',V3.box(.04,1.9,1.7,M(c.pcb,.2,.6),.35,.15,-.1));tower.add(mb);
  const cpu=V3.part('cpu',V3.box(.06,.4,.4,M(c.silver,.9,.25),.4,.6,-.35),(()=>{const f=V3.cyl(.3,.3,.1,M(0x9fb0c8,.9,.3),24);f.rotation.z=Math.PI/2;f.position.set(.5,.6,-.35);return f})());tower.add(cpu);
  const ram=V3.part('ram');for(let i=0;i<2;i++)ram.add(V3.box(.05,.1,.9,M(c.green,.3,.5),.4,.58,.5+i*.12-.12));tower.add(ram);
  const gpu=V3.part('gpu',V3.box(.2,.2,1.5,M(c.dark,.6,.4),.2,-.1,-.1));const gf=V3.cyl(.2,.2,.04,M(c.graphite,.5,.5),20);gf.rotation.z=Math.PI/2;gf.position.set(.33,-.1,.1);gpu.add(gf);tower.add(gpu);
  const psu=V3.part('psu',V3.box(1.1,.55,2.2,M(c.dark,.5,.5),0,-1.15,0));tower.add(psu);
  const hdd=V3.part('storage',V3.box(.35,.3,.7,M(c.silver,.9,.3),-.2,-.55,.65),V3.box(.2,.15,.6,M(c.dark,.4,.5),-.2,-.3,.65));tower.add(hdd);
  const fan=V3.part('fan');const ff=V3.cyl(.38,.38,.04,M(c.graphite,.4,.5),24);ff.rotation.z=Math.PI/2;ff.position.set(-.64,.0,-1.15);fan.add(ff);tower.add(fan);
  [...tower.children].forEach(ch=>{ch.children.forEach(k=>k.position.add(tower.position));g.add(ch)});
  const mon=new THREE.Group();mon.position.set(-1.6,-1.36,0);
  const sc=V3.part('screen',V3.rbox(3.2,.12,1.9,.06,M(c.dark,.4,.4)));sc.children[0].rotation.x=Math.PI/2;sc.children[0].position.set(0,1.5,0);
  mon.add(sc);
  // màn hình hiển thị sơ đồ mạng
  const cv=document.createElement('canvas');cv.width=512;cv.height=320;const x=cv.getContext('2d');
  const gr=x.createLinearGradient(0,0,512,320);gr.addColorStop(0,'#1e3a8a');gr.addColorStop(1,'#2563eb');x.fillStyle=gr;x.fillRect(0,0,512,320);
  x.fillStyle='rgba(255,255,255,.92)';x.fillRect(30,30,200,28);x.font='bold 18px sans-serif';x.fillStyle='#1e3a8a';x.fillText('ping 192.168.1.1',40,50);
  x.fillStyle='rgba(255,255,255,.9)';x.font='16px monospace';['Reply from 192.168.1.1: time=2ms','Reply from 192.168.1.1: time=1ms','Reply from 192.168.1.1: time=2ms','TTL=64  Packets: Lost = 0'].forEach((t,i)=>x.fillText(t,36,100+i*30));
  x.fillStyle='#fff';x.font='bold 14px sans-serif';x.fillText('NetWiz demo',400,300);
  const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;
  const disp=new THREE.Mesh(new THREE.PlaneGeometry(2.95,1.65),new THREE.MeshBasicMaterial({map:tex}));disp.position.set(0,1.5,.07);disp.userData.led=1;sc.add(disp);
  const stand=V3.part('stand',V3.box(.28,.9,.14,M(c.silver,.8,.3),0,.5,-.1),V3.cyl(.8,.9,.07,M(c.silver,.8,.3),32));stand.children[1].position.set(0,0,0);
  mon.add(stand);
  [...mon.children].forEach(ch=>{ch.children.forEach(k=>k.position.add(mon.position));g.add(ch)});
  // bàn phím + chuột
  const kb=V3.part('keyboard',V3.rbox(2.2,.08,.7,.05,M(c.chassis,.4,.5)));kb.children[0].position.set(0,0,2.0);kb.position.y=-1.38;
  const km=V3.mat(0xe8ecf4,.1,.7);for(let r=0;r<4;r++)for(let i=0;i<14;i++)kb.add(V3.box(.12,.03,.1,km,-1.0+i*.155,.07,1.8+r*.15));
  g.add(kb);
  const ms=V3.part('mouse',V3.rbox(.32,.1,.5,.14,M(c.chassis,.4,.5)));ms.children[0].position.set(2.0,0,2.0);ms.position.y=-1.38;g.add(ms);
  g.position.x=0;
  return {group:g,y:.88,scale:1.02,
    parts:{
      case:['Thùng máy (case)','Vỏ chứa các linh kiện. Có lưới thoáng khí và cổng kết nối ở mặt trước và sau.'],
      glass:['Nắp kính bên hông','Cho phép quan sát linh kiện bên trong.'],
      powerbtn:['Nút nguồn','Khởi động máy. Đèn xanh cho biết máy đang bật.'],
      mainboard:['Bo mạch chủ (mainboard)','Nối mọi linh kiện: CPU, RAM, ổ đĩa, card mạng. Trên đó thường có cổng Ethernet tích hợp (NIC).'],
      cpu:['CPU + tản nhiệt','Bộ xử lý trung tâm thực thi chương trình, kể cả các giao thức mạng trong hệ điều hành.'],
      ram:['RAM','Bộ nhớ tạm cho dữ liệu và chương trình đang chạy.'],
      gpu:['Card đồ họa','Xử lý hình ảnh xuất ra màn hình.'],
      psu:['Bộ nguồn (PSU)','Chuyển điện xoay chiều thành điện một chiều cấp cho các linh kiện.'],
      storage:['Ổ lưu trữ','Lưu hệ điều hành, ứng dụng và dữ liệu (HDD/SSD).'],
      fan:['Quạt thùng máy','Thổi luồng khí làm mát.'],
      screen:['Màn hình','Hiển thị kết quả, ví dụ kết quả lệnh ping để kiểm tra kết nối.'],
      stand:['Chân đế màn hình','Giữ màn hình ổn định.'],
      keyboard:['Bàn phím','Thiết bị nhập liệu.'],
      mouse:['Chuột','Thiết bị trỏ.']
    },
    explode:{glass:[1.4,0,0],mainboard:[.9,0,0],cpu:[1.5,.4,0],ram:[1.4,.5,0],gpu:[1.2,-.2,0],psu:[0,-.7,0],storage:[-1.0,-.2,0],fan:[-1.2,0,0],case:[-.2,0,0],powerbtn:[-.7,.2,0],screen:[0,.3,0],stand:[0,-.2,0],keyboard:[0,0,.4],mouse:[0,0,.4]},
    pins:{case:[2.2,1.7,0],cpu:[2.7,.6,-.35],mainboard:[2.6,1.3,-.1],psu:[2.2,-1.1,0],screen:[-1.6,1.5,0],keyboard:[0,-1.0,2.0],storage:[2.0,-.55,.65]},
    camera:{pos:[6.5,3.6,8.5],target:[.4,.9,0]}
  };
};
/* ---------- Firewall ---------- */
V3_DEV.firewall=()=>{
  const g=new THREE.Group(),c=C();
  const body=V3.part('body',V3.rbox(4.4,.6,2.4,.08,M(0x2b1a1a,.7,.4)));g.add(body);
  const bez=V3.part('bezel',V3.box(4.0,.46,.05,M(0x1a1010,.6,.4),0,0,1.22));
  const stripe=V3.box(4.0,.04,.06,V3.led(c.orange),0,.2,1.25);stripe.userData.led=1;bez.add(stripe);g.add(bez);
  // logo ngọn lửa/khiên
  const sh=new THREE.Shape();sh.moveTo(0,.2);sh.quadraticCurveTo(.2,.2,.25,.15);sh.lineTo(.25,-.05);sh.quadraticCurveTo(.2,-.2,0,-.28);sh.quadraticCurveTo(-.2,-.2,-.25,-.05);sh.lineTo(-.25,.15);sh.quadraticCurveTo(-.2,.2,0,.2);
  const shield=V3.part('shield',new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.04,bevelEnabled:false}),V3.led(c.orange)));shield.children[0].position.set(-1.6,-.05,1.24);shield.children[0].userData.led=1;g.add(shield);
  const ez=ports(g,8,-.7,.24,.0,1.23,'ports',null,c.green,1);
  const dmz=V3.part('dmz',V3.box(.2,.13,.05,M(0x07090d,.2,.9),1.6,.05,1.23),V3.box(.14,.07,.03,M(c.amber,.6,.4),1.6,.04,1.245));g.add(dmz);
  const wan=V3.part('wan',V3.box(.2,.13,.05,M(0x07090d,.2,.9),1.9,.05,1.23),V3.box(.14,.07,.03,M(c.red,.6,.4),1.9,.04,1.245));g.add(wan);
  const stat=V3.part('status');[c.green,c.amber,c.red].forEach((col,i)=>{const l=V3.box(.07,.07,.03,V3.led(col),-1.0+i*.12,-.15,1.25);l.userData.led=1;stat.add(l)});g.add(stat);
  const vt=V3.part('vents');const vm=V3.mat(0x090608,.1,.9);for(let i=0;i<18;i++)vt.add(V3.box(.05,.012,1.7,vm,-1.9+i*.22,.305,0));g.add(vt);
  const eng=V3.part('engine',V3.box(1.6,.04,1.1,M(c.pcb,.2,.6),0,-.1,-.2),V3.box(.5,.08,.5,M(c.silver,.9,.25),-.3,-.04,-.2),V3.box(.35,.06,.35,M(c.dark,.4,.4),.4,-.05,-.2));g.add(eng);
  const ears=V3.part('ears');[-1,1].forEach(s=>ears.add(V3.box(.3,.6,.06,M(0x2b1a1a,.8,.3),s*2.35,0,1.17)));g.add(ears);
  return {group:g,y:-.35,
    parts:{
      body:['Khung Firewall','Thiết bị bảo mật đặt ở biên mạng, giữa mạng nội bộ (tin cậy) và Internet (không tin cậy).'],
      bezel:['Mặt trước','Hiển thị trạng thái tổng quát. Dải màu cam là nhận diện nhóm thiết bị bảo mật trong mô hình này.'],
      shield:['Biểu tượng khiên','Biểu trưng cho chức năng bảo vệ mạng.'],
      ports:['Cổng LAN (vùng tin cậy)','Nối vào mạng nội bộ. Firewall kiểm tra gói tin đi qua theo luật (rule) về IP, cổng và giao thức.'],
      dmz:['Cổng DMZ','Vùng đệm cho các máy chủ cung cấp dịch vụ công khai (web, mail), tách biệt với mạng nội bộ.'],
      wan:['Cổng WAN (vùng không tin cậy)','Nối ra Internet. Mọi lưu lượng vào đều bị kiểm soát theo chính sách mặc định chặn (deny-by-default).'],
      status:['Đèn trạng thái','Báo nguồn, hoạt động, cảnh báo/tấn công bị chặn.'],
      vents:['Khe thoát nhiệt','Làm mát cho bộ xử lý kiểm tra gói tin.'],
      engine:['Bộ xử lý kiểm tra gói tin','Thực thi bảng luật (ACL), theo dõi trạng thái kết nối (stateful inspection), có thể lọc ứng dụng và ngăn xâm nhập (IPS).'],
      ears:['Tai gá rack','Bắt vít vào tủ rack.']
    },
    explode:{bezel:[0,0,.6],shield:[0,0,.9],ports:[0,.0,1.0],dmz:[.3,0,1.4],wan:[.6,0,1.8],status:[0,-.3,1.1],vents:[0,.9,0],engine:[0,-.7,0],ears:[0,0,.6],body:[0,0,0]},
    pins:{ports:[-.2,.3,1.3],dmz:[1.6,.35,1.3],wan:[1.9,-.25,1.3],engine:[0,-.3,-.2],shield:[-1.6,.35,1.3],vents:[1.5,.4,0]},
    camera:{pos:[4.8,3.2,6.0],target:[0,0,0]}
  };
};
/* ---------- Access Point (trần) ---------- */
V3_DEV.ap=()=>{
  const g=new THREE.Group(),c=C();
  const dome=V3.part('dome');
  const dm=new THREE.Mesh(new THREE.SphereGeometry(1.5,48,24,0,Math.PI*2,0,Math.PI/2.6),M(c.white,.1,.28));dm.scale.y=.55;dm.position.y=.0;dome.add(dm);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(1.5,.05,12,64),M(c.silver,.7,.3));rim.rotation.x=Math.PI/2;rim.position.y=.0;rim.scale.set(1,1,1);dome.add(rim);
  g.add(dome);
  const ring=V3.part('ring');const rg=new THREE.Mesh(new THREE.TorusGeometry(.7,.04,12,48),V3.led(c.cyan));rg.rotation.x=Math.PI/2;rg.position.y=.52;rg.userData.led=1;ring.add(rg);g.add(ring);
  const bp=V3.part('mount',V3.cyl(1.35,1.4,.14,M(c.graphite,.5,.5),48));bp.children[0].position.y=-.12;
  const rj=V3.box(.4,.1,.3,M(0x07090d,.2,.9),0,-.2,.9);bp.add(rj);g.add(bp);
  const ant=V3.part('antenna');
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;const p=V3.cyl(.05,.05,.4,M(c.dark,.4,.5),8);p.position.set(Math.cos(a)*.8,-.35,Math.sin(a)*.8);ant.add(p)}
  const pcb=V3.box(1.7,.03,1.7,M(c.pcb,.2,.6),0,.15,0);ant.add(pcb);g.add(ant);
  const radio=V3.part('radio');const chip=V3.box(.5,.07,.5,M(c.silver,.9,.25),0,.21,0);radio.add(chip);
  [[.6,.2],[-.6,-.2]].forEach(([x,z])=>radio.add(V3.box(.3,.05,.3,M(c.dark,.4,.4),x,.19,z)));g.add(radio);
  // sóng Wi-Fi minh họa
  const waves=new THREE.Group();waves.name='waves';
  for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(2+i*.9,.02,6,64,Math.PI*1.2),new THREE.MeshBasicMaterial({color:c.cyan,transparent:true,opacity:.45-i*.1}));r.rotation.x=Math.PI/2;r.position.y=.35;r.userData.led=1;waves.add(r)}
  waves.userData.part='waves';g.add(waves);
  g.userData.anim=(t)=>{waves.children.forEach((r,i)=>{r.scale.setScalar(1+.05*Math.sin(t*1.6+i));r.material.opacity=.42-i*.1+.12*Math.sin(t*1.6-i)})};
  return {group:g,y:-.1,
    parts:{
      dome:['Vỏ AP','Vỏ nhựa chứa ăng-ten và bo mạch. Treo trần để phủ sóng đều cho phòng.'],
      ring:['Đèn vòng trạng thái','Màu sắc cho biết trạng thái: đang khởi động, đã kết nối, lỗi.'],
      mount:['Đế gắn trần','Bắt cố định lên trần hoặc tường và có cổng cáp mạng PoE.'],
      antenna:['Ăng-ten & bo mạch RF','Ăng-ten MIMO thu phát nhiều luồng dữ liệu cùng lúc. Bo mạch xử lý tín hiệu vô tuyến băng tần 2.4/5 GHz.'],
      radio:['Chip vô tuyến (radio)','Điều chế và giải điều chế tín hiệu Wi-Fi (chuẩn 802.11). AP là cầu nối giữa mạng không dây và mạng có dây (Tầng 1–2).'],
      waves:['Sóng Wi-Fi (minh họa)','Vòng sóng chỉ minh họa vùng phủ sóng, không biểu diễn đúng bức xạ thực tế.']
    },
    explode:{dome:[0,1.2,0],ring:[0,.8,0],mount:[0,-.9,0],antenna:[0,-.2,0],radio:[0,.4,0],waves:[0,0,0]},
    pins:{dome:[1.2,.5,0],ring:[.7,.9,0],mount:[0,-.35,1.0],radio:[0,.5,0],antenna:[-.8,-.5,.8]},
    camera:{pos:[4.8,3.4,5.6],target:[0,.2,0]}
  };
};
})();

/* ---------- Giao diện tab ---------- */
V3.register('devices','Thiết bị mạng',async function(host,ctx){
  if(!V3.webgl())return v3Fallback2D(host,'devices');
  await V3.load();
  const key=V3_DEV[ctx.sub]?ctx.sub:'router';
  let st=null,cur=null,labelsOn=true,exploded=false,selected=null,pinsEls=[],partsMap={};
  host.innerHTML=`<div class="card v3-card">
    <div class="v3-toolbar">
      <div class="chips" id="v3d-pick">${Object.keys(V3_DEV).map(k=>`<button class="chip ${k===key?'active':''}" data-dev="${k}">${V3D_ICON[k]}</button>`).join('')}</div>
      <div class="v3-tools">
        <button class="btn btn-ghost btn-sm" id="v3d-lbl" aria-pressed="true">Nhãn: bật</button>
        <button class="btn btn-ghost btn-sm" id="v3d-exp" aria-pressed="false">Chế độ: tổng quan</button>
        <button class="btn btn-ghost btn-sm" id="v3d-rot" aria-pressed="false">Tự xoay</button>
        <button class="btn btn-ghost btn-sm" id="v3d-reset">Đặt lại góc nhìn</button>
      </div>
    </div>
    <div class="v3-layout"><div class="v3-view" id="v3d-view"></div>
      <aside class="v3-side" aria-live="polite" id="v3d-info"></aside></div>
    <p class="v3-hint small">Kéo chuột để xoay, cuộn để phóng to, nhấp vào bộ phận hoặc nút số để xem giải thích. Mô hình mang tính minh họa, không đúng tỉ lệ thiết bị thật.</p></div>`;
  const view=$('#v3d-view');
  st=V3.Stage(view,{label:'Mô hình 3D thiết bị mạng. Kéo để xoay, cuộn để phóng to.',ground:7});
  const THREE=st.THREE;
  const info=$('#v3d-info');
  function showInfo(id){
    selected=id;const o=cur&&cur.parts[id];
    if(!o){info.innerHTML=`<h3>${V3D_ICON[$('#v3d-pick .active').dataset.dev]}</h3><p class="muted">${esc(cur.intro||'Nhấp vào một bộ phận của thiết bị hoặc chọn từ danh sách bên dưới để xem chức năng.')}</p>${list()}`;bindList();return}
    info.innerHTML=`<h3>${esc(o[0])}</h3><p>${esc(o[1])}</p><button class="btn btn-ghost btn-sm" id="v3d-back">← Danh sách bộ phận</button>`;
    $('#v3d-back').onclick=()=>{highlight(null);showInfo(null)};
  }
  const list=()=>`<div class="v3-parts" role="list">${Object.entries(cur.parts).map(([id,p])=>`<button class="v3-part" role="listitem" data-part="${id}">${esc(p[0])}</button>`).join('')}</div>`;
  function bindList(){$$('#v3d-info [data-part]').forEach(b=>b.onclick=()=>{highlight(b.dataset.part);showInfo(b.dataset.part)})}
  function highlight(id){
    Object.entries(partsMap).forEach(([k,g])=>V3.setEmissive(g,0x3b82f6,k===id));
    pinsEls.forEach(p=>p.el.classList.toggle('on',p.id===id));
  }
  function setExplode(on){
    exploded=on;
    Object.entries(partsMap).forEach(([id,g])=>{const e=cur.explode[id]||[0,0,0];g.userData._to=on?new THREE.Vector3(...e):new THREE.Vector3(0,0,0)});
    const lid=partsMap.lid;if(lid)lid.visible=!on&&false;
    $('#v3d-exp').textContent='Chế độ: '+(on?'tách chi tiết':'tổng quan');$('#v3d-exp').setAttribute('aria-pressed',on);
    if(on)st.setView([cur.camera.pos[0]*1.25,cur.camera.pos[1]*1.2,cur.camera.pos[2]*1.25],cur.camera.target);else st.setView(cur.camera.pos,cur.camera.target);
  }
  function build(k){
    if(cur){V3.dropLabels(cur.group);st.scene.remove(cur.group);cur.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const a=Array.isArray(o.material)?o.material:[o.material];a.forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}})}
    pinsEls.forEach(p=>p.obj.parent&&p.obj.parent.remove(p.obj));pinsEls=[];partsMap={};
    cur=V3_DEV[k]();cur.group.scale.setScalar(cur.scale||1);cur.group.position.y=cur.y||0;st.scene.add(cur.group);
    cur.group.children.forEach(ch=>{if(ch.userData.part)partsMap[ch.userData.part]=ch;ch.userData._to=new THREE.Vector3();ch.userData._home=ch.position.clone()});
    // gán lại mô tả cho nhóm có part trùng tên (ví dụ nhóm lồng nhau)
    const SHORT={antenna:'Ăng-ten',leds:'LED',wan:'WAN',lan:'LAN',body:'Thân máy',ports:'Cổng',uplink:'Uplink',console:'Console',ears:'Tai rack',fan:'Quạt',drives:'Ổ đĩa',psu:'Nguồn',cpu:'CPU',ram:'RAM',nic:'Card mạng',bezel:'Mặt trước',case:'Thùng máy',mainboard:'Mainboard',screen:'Màn hình',keyboard:'Bàn phím',storage:'Ổ lưu trữ',dmz:'DMZ',shield:'Khiên',vents:'Tản nhiệt',dome:'Vỏ AP',ring:'Đèn vòng',mount:'Đế gắn',radio:'Radio'};
    Object.entries(cur.pins||{}).forEach(([id,pos],i)=>{
      const p=cur.parts[id];if(!p||!partsMap[id])return;
      const o=V3.pin((i+1)+' · '+(SHORT[id]||p[0].split('(')[0].trim()),new THREE.Vector3(...pos),()=>{highlight(id);showInfo(id)},p[0]);
      partsMap[id].add(o);pinsEls.push({id,el:o.element,obj:o});
    });
    st.setLabels(labelsOn);
    st.resetView();st.camera.position.set(...cur.camera.pos);st.controls.target.set(...cur.camera.target);st.controls.update();
    st.onFrame=(dt,t)=>{
      for(const g of Object.values(partsMap)){const to=g.userData._to,h=g.userData._home;if(!to)continue;const tx=h.x+to.x,ty=h.y+to.y,tz=h.z+to.z;const k2=1-Math.pow(.0005,dt);g.position.x+=(tx-g.position.x)*k2;g.position.y+=(ty-g.position.y)*k2;g.position.z+=(tz-g.position.z)*k2}
      // Marker ở mặt khuất (ví dụ cổng WAN/LAN phía sau khi đang nhìn mặt trước) mờ đi để không gây hiểu nhầm vị trí.
      const cp=st.camera.position,cl=Math.hypot(cp.x,cp.z)||1,v=new THREE.Vector3();
      pinsEls.forEach(p=>{p.obj.getWorldPosition(v);const l=Math.hypot(v.x,v.z);const dot=l<.6||Math.abs(v.z)<.8?1:(v.x*cp.x+v.z*cp.z)/(l*cl);
        const back=dot<.05;p.el.style.opacity=back?.18:1;p.el.style.pointerEvents=back?'none':'auto'});
      if(cur.group.userData.anim&&!V3.reduced())cur.group.userData.anim(t);
    };
    exploded=false;$('#v3d-exp').textContent='Chế độ: tổng quan';$('#v3d-exp').setAttribute('aria-pressed','false');
    selected=null;showInfo(null);
  }
  build(key);
  st.renderer.domElement.addEventListener('click',ev=>{
    if(Math.abs(ev.clientX-(st._dx??ev.clientX))>4||Math.abs(ev.clientY-(st._dy??ev.clientY))>4)return;
    const hit=st.pick(ev,Object.values(partsMap));
    if(hit){const id=hit.userData.part;highlight(id);showInfo(id)}
  });
  st.renderer.domElement.addEventListener('pointerdown',ev=>{st._dx=ev.clientX;st._dy=ev.clientY});
  $$('#v3d-pick [data-dev]').forEach(b=>b.onclick=()=>{
    $$('#v3d-pick .chip').forEach(x=>x.classList.toggle('active',x===b));
    history.replaceState(null,'','#/'+parseHash().name+'/devices.'+b.dataset.dev);build(b.dataset.dev);
  });
  $('#v3d-lbl').onclick=e=>{labelsOn=!labelsOn;st.setLabels(labelsOn);e.currentTarget.textContent='Nhãn: '+(labelsOn?'bật':'tắt');e.currentTarget.setAttribute('aria-pressed',labelsOn)};
  $('#v3d-exp').onclick=()=>setExplode(!exploded);
  $('#v3d-rot').onclick=e=>{st.autoRotate=!st.autoRotate;e.currentTarget.setAttribute('aria-pressed',st.autoRotate);e.currentTarget.classList.toggle('on',st.autoRotate)};
  $('#v3d-reset').onclick=()=>{highlight(null);showInfo(null);setExplode(false);st.setView(cur.camera.pos,cur.camera.target)};
  window._v3dev={get st(){return st},get cur(){return cur},select:id=>{highlight(id);showInfo(id)}};
  return ()=>{st.dispose();window._v3dev=null};
});

/* ---------- Phương án 2D khi không có WebGL ---------- */
function v3Fallback2D(host,kind){
  const rows=kind==='devices'?Object.keys(V3_DEV).map(k=>{const d=V3_DEV[k];return null}):[];
  const info={
    router:['Router','Nối các mạng khác nhau, định tuyến gói tin ở Tầng 3. Có cổng WAN, nhiều cổng LAN, ăng-ten Wi-Fi.'],
    switch:['Switch','Chuyển khung theo địa chỉ MAC ở Tầng 2. Nhiều cổng RJ-45, cổng uplink, cổng console.'],
    server:['Server','Phục vụ dịch vụ cho máy khách. Có CPU/RAM mạnh, ổ cứng hot-swap, nguồn dự phòng, card mạng.'],
    pc:['Máy tính (PC)','Thiết bị đầu cuối của người dùng. Gồm case, mainboard, CPU, RAM, ổ lưu trữ, card mạng, màn hình.'],
    firewall:['Firewall','Kiểm soát lưu lượng giữa mạng tin cậy và không tin cậy theo luật. Có cổng LAN, DMZ, WAN.'],
    ap:['Access Point','Cầu nối không dây-có dây, phát Wi-Fi 2.4/5 GHz, thường cấp điện qua PoE.']
  };
  host.innerHTML=`<div class="card"><div class="alert alert-warn">Trình duyệt hoặc thiết bị này không hỗ trợ WebGL nên mô hình 3D chưa hiển thị. Dưới đây là phiên bản mô tả 2D.</div>
  <div class="grid-2">${Object.values(info).map(([t,d])=>`<div class="card" style="box-shadow:none"><b>${t}</b><p class="muted small">${d}</p></div>`).join('')}</div></div>`;
}

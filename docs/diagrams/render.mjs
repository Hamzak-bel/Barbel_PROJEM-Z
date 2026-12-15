// node docs/diagrams/render.mjs
import { writeFileSync } from 'node:fs';

function render({title,w,h,boxes=[],links=[],seq,steps}) {
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Segoe UI,Arial,sans-serif" font-size="14" fill="#ecf6ff">
<title>${esc(title)}</title>
<defs>
<marker id="arrow" orient="auto" refX="10" refY="5" markerWidth="10" markerHeight="10"><path d="M0 0 L10 5 L0 10Z" fill="#52dded"/></marker>
<marker id="open" orient="auto" refX="10" refY="5" markerWidth="12" markerHeight="12"><path d="M0 0 L10 5 L0 10Z" fill="#101722" stroke="#52dded"/></marker>
</defs><rect width="100%" height="100%" fill="#101722"/>`;
  function label(x,y,text,color='#edf6ff',anchor='middle',bold=false) {
    svg += `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-weight="${bold?700:400}">${esc(text)}</text>\n`;
  }
  label(24,36,title,'#a3f75b','start',true);
  if(seq) {
    const x=i=>120+i*(w-240)/(seq.length-1);
    seq.forEach((name,i)=>{
      boxes.push([x(i)-108,60,216,name]);
      links.push([x(i)+',104 '+x(i)+','+(h-12),'dash']);
    });
    steps.forEach(([a,b,msg],i)=>{
      const y=160+i*66;
      links.push([x(a)+','+y+' '+x(b)+','+y,b<a?'arrow dash':'arrow',msg,(x(a)+x(b))/2,y-10]);
    });
  }
  for(const [x,y,width,name,...lines] of boxes) {
    const height=44+lines.length*22;
    svg+=`<rect x="${x}" y="${y}" rx="${name.startsWith('(')?22:8}" width="${width}" height="${height}" fill="#192638" stroke="#43637e"/>`;
    label(x+width/2,y+27,name,'#60e8fc','middle',true);
    lines.forEach((line,i)=>label(x+12,y+52+22*i,line,'#ebf2ff','start'));
  }
  for(const [points,style='',msg,x,y] of links) {
    const end=style.includes('open')?'open':style.includes('arrow')?'arrow':'';
    svg+=`<polyline points="${points}" fill="none" stroke="#52dded" stroke-width="1.5" ${style.includes('dash')?'stroke-dasharray="6 5"':''} ${end?'marker-end="url(#'+end+')"':''}/>`;
    if(msg) label(x,y,msg,'#ceebff');
  }
  return svg+'</svg>';
}

const diagrams = {
  review: {
    title: 'BARBEL 4.1  /  Hizmeti değerlendirme',
    w: 1550, h: 810,
    seq: ['Müşteri · React', 'ApiServlet', 'ReviewService', 'JdbcReviewDao', 'MySQL'],
    steps: [
      [0,1,'GET /requests/{id}/review'], [1,2,'read(id, oturum, rol)'],
      [2,3,'request(id) ve report'], [3,4,'Sahip, durum, kayıt'],
      [4,0,'Yetkili müşteriye mevcut puan ve yorum veya boş liste'],
      [0,1,'POST (yeni) veya PUT (düzenle)'], [1,2,'save(id, oturum, rol, puan, yorum, düzenle)'],
      [2,3,'Sahiplik ve durum kontrolü'], [3,4,'INSERT veya UPDATE · UNIQUE'],
      [4,0,'Güncel kayıt ve bildirim  /  çakışmada 409']
    ]
  },
  "login": {
    "title": "Oturum açma  /  başarılı giriş",
    "w": 1500,
    "h": 723,
    "seq": [
      "React · LoginForm",
      "ApiServlet",
      "AccountService",
      "JdbcUserDao",
      "MySQL"
    ],
    "steps": [
      [
        0,
        1,
        "POST /api/auth/login"
      ],
      [
        1,
        2,
        "authenticate(identifier, password, client)"
      ],
      [
        2,
        3,
        "findCredentialsByEmail veya Username"
      ],
      [
        3,
        4,
        "SELECT users"
      ],
      [
        4,
        3,
        "Hesap ve parola özeti"
      ],
      [
        3,
        2,
        "Optional<Credentials>"
      ],
      [
        2,
        1,
        "PasswordHasher.verify → SignedIn"
      ],
      [
        1,
        0,
        "Yeni oturum · LoginResponse"
      ]
    ]
  },
  "request": {
    "title": "Servis talebi  /  cihaz sahipliği ve otomatik atama",
    "w": 1500,
    "h": 1251,
    "seq": [
      "React · addRequest",
      "ApiServlet",
      "ServiceApp",
      "JDBC DAO",
      "MySQL"
    ],
    "steps": [
      [
        0,
        1,
        "POST /api/requests"
      ],
      [
        1,
        2,
        "addRequest(owner, deviceId, description)"
      ],
      [
        2,
        3,
        "JdbcDeviceDao.findOwnedById"
      ],
      [
        3,
        4,
        "SELECT devices · owner_user_id"
      ],
      [
        4,
        3,
        "Cihaz"
      ],
      [
        3,
        2,
        "Optional<Device>"
      ],
      [
        2,
        3,
        "JdbcUserDao.findTechnicianForNewRequest"
      ],
      [
        3,
        4,
        "Açık iş sayısı ve id ile sırala"
      ],
      [
        4,
        3,
        "Aktif teknisyen"
      ],
      [
        3,
        2,
        "Optional<Technician>"
      ],
      [
        2,
        3,
        "JdbcServiceRequestDao.create"
      ],
      [
        3,
        4,
        "INSERT talep + append geçmiş · COMMIT"
      ],
      [
        4,
        3,
        "Oluşan kimlik"
      ],
      [
        3,
        2,
        "ServiceRequest"
      ],
      [
        2,
        1,
        "long id"
      ],
      [
        1,
        0,
        "201 Created"
      ]
    ]
  },
  "work": {
    "title": "İş güncelleme  /  atanan teknisyen · geçerli durum geçişi",
    "w": 1500,
    "h": 1317,
    "seq": [
      "React · saveWork",
      "ApiServlet",
      "ServiceApp",
      "JdbcServiceRequestDao",
      "MySQL"
    ],
    "steps": [
      [
        0,
        1,
        "POST /api/requests/{id}/work"
      ],
      [
        1,
        2,
        "updateWork(…)"
      ],
      [
        2,
        3,
        "findByIdForTechnician"
      ],
      [
        3,
        4,
        "SELECT · id ve technician_id"
      ],
      [
        4,
        3,
        "Talep"
      ],
      [
        3,
        2,
        "Optional<ServiceRequest>"
      ],
      [
        2,
        3,
        "updateWork(current, previous)"
      ],
      [
        3,
        4,
        "SELECT … FOR UPDATE · ödeme kontrolü"
      ],
      [
        3,
        4,
        "UPDATE + append geçmiş · COMMIT"
      ],
      [
        4,
        3,
        "Başarı"
      ],
      [
        3,
        2,
        "true"
      ],
      [
        2,
        3,
        "findByIdForTechnician"
      ],
      [
        3,
        4,
        "SELECT güncel talep"
      ],
      [
        4,
        3,
        "Son kayıt"
      ],
      [
        3,
        2,
        "Optional<ServiceRequest>"
      ],
      [
        2,
        1,
        "ServiceRequest"
      ],
      [
        1,
        0,
        "200 RequestResponse"
      ]
    ]
  },
  "payment": {
    "title": "Demo ödeme · onaylanan tutar yalnızca karşılaştırılır",
    "w": 1380,
    "h": 856,
    "seq": [
      "PaymentPanel",
      "ApiServlet",
      "PaymentService",
      "JdbcPaymentDao",
      "MySQL"
    ],
    "steps": [
      [
        0,
        1,
        "POST …/payment"
      ],
      [
        1,
        2,
        "app.request sonrası pay"
      ],
      [
        2,
        3,
        "pay(id, owner, expected)"
      ],
      [
        3,
        4,
        "SELECT … FOR UPDATE"
      ],
      [
        4,
        3,
        "status, final_cost"
      ],
      [
        3,
        4,
        "validate sonrası SELECT payments"
      ],
      [
        3,
        4,
        "INSERT payments · read"
      ],
      [
        3,
        4,
        "commit / hata → rollback"
      ],
      [
        3,
        2,
        "Payment"
      ],
      [
        2,
        1,
        "Payment"
      ],
      [
        1,
        0,
        "201 PaymentResponse"
      ]
    ]
  },
  "status": {
    "title": "RequestStatus.canTransitionTo  /  aynı durumdaki düzenlemeler yeni geçiş sayılmaz",
    "w": 1080,
    "h": 350,
    "boxes": [
      [
        30,
        90,
        200,
        "ATANDI"
      ],
      [
        295,
        90,
        200,
        "İNCELEMEDE"
      ],
      [
        560,
        90,
        200,
        "ONARIMDA"
      ],
      [
        825,
        90,
        200,
        "TAMAMLANDI"
      ],
      [
        550,
        260,
        200,
        "ONARILAMADI"
      ]
    ],
    "links": [
      [
        "230,112 295,112",
        "arrow"
      ],
      [
        "495,112 560,112",
        "arrow"
      ],
      [
        "760,112 825,112",
        "arrow"
      ],
      [
        "395,134 395,282 550,282",
        "arrow"
      ],
      [
        "660,134 660,260",
        "arrow"
      ]
    ]
  }
};
for (const [key, drawing] of Object.entries(diagrams))
  writeFileSync(new URL(key + '.svg', import.meta.url), render(drawing) + '\n');

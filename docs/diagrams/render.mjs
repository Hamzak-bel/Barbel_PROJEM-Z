// node docs/diagrams/render.mjs
import { writeFileSync } from 'node:fs';

function render({title,w,h,boxes=[],links=[],seq,steps}) {
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Segoe UI,Arial,sans-serif" font-size="15" fill="#ecf6ff">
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
  "uml": {
    "title": "01   Sınıf diyagramı  /  temel ilişkiler",
    "w": 1150,
    "h": 993,
    "boxes": [
      [
        430,
        60,
        290,
        "User {abstract}",
        "− id: Long",
        "+ getRole(): UserRole {abstract}"
      ],
      [
        45,
        210,
        250,
        "Customer",
        "+ getRole(): UserRole"
      ],
      [
        835,
        210,
        250,
        "Technician",
        "+ getRole(): UserRole"
      ],
      [
        45,
        350,
        250,
        "Device",
        "− owner: Customer"
      ],
      [
        835,
        350,
        250,
        "ServiceRequest",
        "− device: Device",
        "− technician: Technician",
        "+ updateWork(…): void"
      ],
      [
        45,
        510,
        250,
        "PaymentService",
        "− payments: PaymentDao",
        "+ pay(…): Payment"
      ],
      [
        420,
        510,
        300,
        "«interface» PaymentDao",
        "+ find(long): Payment",
        "+ pay(…): Payment"
      ],
      [
        835,
        510,
        250,
        "JdbcPaymentDao",
        "+ pay(…): Payment"
      ],
      [
        28,
        655,
        303,
        "ComponentDiagnosisService",
        "− dao: ComponentDiagnosisDao",
        "+ read(…): Result",
        "+ save(…): Result"
      ],
      [
        403,
        655,
        335,
        "«interface» ComponentDiagnosisDao",
        "+ find(…): List<ComponentDiagnosis>",
        "+ save(…): List<ComponentDiagnosis>"
      ],
      [
        805,
        655,
        313,
        "JdbcComponentDiagnosisDao",
        "+ find(…): List<ComponentDiagnosis>",
        "+ save(…): List<ComponentDiagnosis>"
      ],
      [
        403,
        810,
        335,
        "«record» ComponentDiagnosis",
        "− serviceRequestId: long",
        "− component: HardwareComponent",
        "− severity: DiagnosisSeverity",
        "− repairAction: RepairAction"
      ]
    ],
    "links": [
      [
        "170,210 170,104 430,104",
        "open"
      ],
      [
        "960,210 960,104 720,104",
        "open"
      ],
      [
        "170,276 170,350",
        "",
        "1     ↔     0..*",
        235,
        318
      ],
      [
        "960,276 960,350",
        "",
        "1     ↔     0..*",
        1025,
        318
      ],
      [
        "295,382 835,382",
        "",
        "1   Device                                         0..*   ServiceRequest",
        560,
        370
      ],
      [
        "835,543 720,543",
        "open dash"
      ],
      [
        "295,543 420,543",
        "arrow dash",
        "kullanır",
        355,
        532
      ],
      [
        "331,708 403,708",
        "arrow dash"
      ],
      [
        "805,708 738,708",
        "open dash"
      ],
      [
        "570,743 570,810",
        "arrow dash"
      ],
      [
        "1085,385 1134,385 1134,868 738,868",
        "",
        "1    talep    0..*",
        926,
        852
      ]
    ]
  },
  "er": {
    "title": "02   MySQL  /  PK birincil   FK dış   UQ benzersiz",
    "w": 1190,
    "h": 1010,
    "boxes": [
      [
        24,
        70,
        245,
        "users",
        "PK id",
        "full_name",
        "UQ email",
        "password_hash",
        "role",
        "active",
        "created_at"
      ],
      [
        455,
        70,
        255,
        "devices",
        "PK id",
        "FK owner_user_id",
        "device_type",
        "brand",
        "model",
        "UQ serial_number",
        "created_at"
      ],
      [
        900,
        70,
        265,
        "service_requests",
        "PK id",
        "FK device_id",
        "FK technician_id",
        "issue_description",
        "status",
        "diagnosis",
        "repair_notes",
        "estimated_cost",
        "final_cost",
        "created_at",
        "updated_at"
      ],
      [
        430,
        410,
        290,
        "service_request_history",
        "PK id",
        "FK service_request_id",
        "FK changed_by_user_id",
        "previous_status",
        "new_status",
        "note",
        "created_at"
      ],
      [
        900,
        460,
        265,
        "payments",
        "PK id",
        "FK UQ service_request_id",
        "amount",
        "payment_status",
        "payment_method",
        "UQ transaction_reference",
        "paid_at"
      ],
      [
        425,
        720,
        330,
        "component_diagnoses",
        "PK id",
        "FK service_request_id",
        "component",
        "severity",
        "diagnosis_note",
        "repair_action",
        "FK diagnosed_by",
        "created_at, updated_at",
        "UQ (service_request_id, component)"
      ]
    ],
    "links": [
      [
        "269,138 455,138",
        "",
        "1    sahip    0..*",
        362,
        128
      ],
      [
        "710,138 900,138",
        "",
        "1    cihaz    0..*",
        805,
        128
      ],
      [
        "145,268 145,328 900,328",
        "",
        "1    teknisyen    0..*",
        542,
        317
      ],
      [
        "90,268 90,504 430,504",
        "",
        "1    aktör    0..*",
        290,
        494
      ],
      [
        "900,344 804,344 804,463 720,463",
        "",
        "1  →  0..*",
        762,
        451
      ],
      [
        "1030,356 1030,460",
        "",
        "1    →    0..1",
        1092,
        417
      ],
      [
        "48,268 48,863 425,863",
        "",
        "1   teknisyen   0..*",
        228,
        850
      ],
      [
        "1100,356 1178,356 1178,784 755,784",
        "",
        "1   talep   0..*",
        963,
        770
      ]
    ]
  },
  "system": {
    "title": "03   İstek yolu  /  geliştirme ortamı",
    "w": 1020,
    "h": 438,
    "boxes": [
      [
        30,
        80,
        240,
        "React · App.jsx",
        "apiRequest · fetch"
      ],
      [
        390,
        80,
        240,
        "Vite · 5173",
        "/api → /servis/api"
      ],
      [
        750,
        80,
        240,
        "Tomcat 10.1 · 8080",
        "ApiAuthFilter"
      ],
      [
        750,
        224,
        240,
        "ApiServlet",
        "dispatch · Gson"
      ],
      [
        390,
        224,
        240,
        "ServiceApp",
        "PaymentService"
      ],
      [
        30,
        224,
        240,
        "DAO interface",
        "Jdbc…Dao"
      ],
      [
        30,
        352,
        240,
        "JDBC",
        "DatabaseConnection.open"
      ],
      [
        390,
        352,
        240,
        "MySQL",
        "servis_db · InnoDB"
      ]
    ],
    "links": [
      [
        "270,110 390,110",
        "arrow",
        "JSON",
        330,
        100
      ],
      [
        "630,110 750,110",
        "arrow",
        "proxy",
        690,
        100
      ],
      [
        "870,146 870,224",
        "arrow",
        "session",
        915,
        188
      ],
      [
        "750,252 630,252",
        "arrow"
      ],
      [
        "390,252 270,252",
        "arrow"
      ],
      [
        "150,290 150,352",
        "arrow"
      ],
      [
        "270,382 390,382",
        "arrow",
        "SQL",
        330,
        372
      ]
    ]
  },
  "use": {
    "title": "04   Kullanım senaryoları  /  yalnızca sahip olunan veya atanan talep",
    "w": 960,
    "h": 505,
    "boxes": [
      [
        30,
        195,
        170,
        "USER"
      ],
      [
        760,
        195,
        170,
        "TECHNICIAN"
      ],
      [
        336,
        65,
        288,
        "( Cihaz kaydet )"
      ],
      [
        336,
        120,
        288,
        "( Talep aç )"
      ],
      [
        336,
        175,
        288,
        "( Demo ödeme yap )"
      ],
      [
        336,
        230,
        288,
        "( Giriş ve çıkış )"
      ],
      [
        336,
        285,
        288,
        "( Talep ve geçmişi gör )"
      ],
      [
        336,
        340,
        288,
        "( Ödeme ve makbuzu gör )"
      ],
      [
        336,
        395,
        288,
        "( Atanmış kuyruğu gör )"
      ],
      [
        336,
        450,
        288,
        "( İşi ve durumu güncelle )"
      ]
    ],
    "links": [
      [
        "200,217 336,87"
      ],
      [
        "200,217 336,142"
      ],
      [
        "200,217 336,197"
      ],
      [
        "200,217 336,252"
      ],
      [
        "200,217 336,307"
      ],
      [
        "200,217 336,362"
      ],
      [
        "760,217 624,252"
      ],
      [
        "760,217 624,307"
      ],
      [
        "760,217 624,362"
      ],
      [
        "760,217 624,417"
      ],
      [
        "760,217 624,472"
      ]
    ]
  },
  "login": {
    "title": "05   Oturum açma",
    "w": 1380,
    "h": 658,
    "seq": [
      "LoginPage",
      "ApiServlet",
      "ServiceApp",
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
        "login(email, password)"
      ],
      [
        2,
        3,
        "findCredentialsByEmail"
      ],
      [
        3,
        4,
        "SELECT"
      ],
      [
        4,
        3,
        "users"
      ],
      [
        3,
        2,
        "Credentials"
      ],
      [
        2,
        1,
        "PasswordHasher.verify → User"
      ],
      [
        1,
        0,
        "getSession(true) · LoginResponse"
      ]
    ]
  },
  "request": {
    "title": "06   Talep ve geçmiş aynı transaction içinde",
    "w": 1380,
    "h": 790,
    "seq": [
      "App",
      "ApiServlet",
      "ServiceApp",
      "JdbcServiceRequestDao",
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
        "addRequest"
      ],
      [
        2,
        3,
        "create(request)"
      ],
      [
        3,
        4,
        "INSERT service_requests"
      ],
      [
        4,
        3,
        "id"
      ],
      [
        3,
        4,
        "append · INSERT history"
      ],
      [
        3,
        4,
        "commit / hata → rollback"
      ],
      [
        3,
        2,
        "ServiceRequest"
      ],
      [
        2,
        1,
        "id"
      ],
      [
        1,
        0,
        "201 Created"
      ]
    ]
  },
  "payment": {
    "title": "07   Demo ödeme · onaylanan tutar yalnızca karşılaştırılır",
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
    "title": "08   RequestStatus.canTransitionTo  /  aynı durumdaki düzenlemeler yeni geçiş sayılmaz",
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

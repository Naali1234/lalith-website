let state = {logo:"",heroImage:"",storyImage:"",heroTitle:"",heroText:"",storyTitle:"",storyText:"",whatsapp:"",socialLinks:{},products:[],collections:[]};
let currentFilter = "All";
let pendingImage = "";
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function safeText(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function money(p){return p!==""&&p!==null&&p!==undefined&&!Number.isNaN(Number(p))?"QAR "+Number(p).toLocaleString("en-QA",{minimumFractionDigits:2,maximumFractionDigits:2}):"Price on enquiry"}
function whatsappUrl(name){const n=(state.whatsapp||"").replace(/\D/g,"");const msg=encodeURIComponent("Hello LALITH, I am interested in "+name+". Please share more details.");return n?"https://wa.me/"+n+"?text="+msg:"https://wa.me/?text="+encodeURIComponent("Hello LALITH, I would like to enquire about your jewellery collection.")}
function renderProducts(){
 const q=(document.getElementById("searchProducts")?.value||"").toLowerCase();
 const items=state.products.filter(p=>(currentFilter==="All"||p.category===currentFilter)&&((p.name+" "+p.details+" "+p.category).toLowerCase().includes(q)));
 const grid=document.getElementById("productGrid");
 grid.innerHTML=items.length?items.map(p=>`<article class="product"><div class="product-img"><img src="${p.image}" alt="${safeText(p.name)}"></div><div class="product-info"><h3>${safeText(p.name)}</h3><p>${safeText(p.details)}</p><div class="product-bottom"><span class="price ${p.price===""?"muted":""}">${money(p.price)}</span><a class="enquire" href="${whatsappUrl(p.name)}" target="_blank" rel="noopener">Enquire</a></div></div></article>`).join(""):'<div class="empty">No products found. Please try another search.</div>';
}
function renderCollections(){const grid=document.getElementById("customCollectionsGrid");if(!grid)return;grid.innerHTML=(state.collections||[]).map(c=>`<article class="custom-collection-card"><img src="${c.image}" alt="${safeText(c.name)}"><div><h3>${safeText(c.name)}</h3><p>${safeText(c.description||"")}</p></div></article>`).join("");document.getElementById("customCollectionsSection").classList.toggle("hidden",!(state.collections||[]).length)}
function renderAdminCollections(){const box=document.getElementById("adminCollectionList");if(!box)return;box.innerHTML=(state.collections||[]).map(c=>`<div class="admin-row"><img src="${c.image}" alt=""><div><b>${safeText(c.name)}</b><small>${safeText(c.description||"")}</small></div><button data-collection-edit="${safeText(c.id)}">Edit</button><button data-collection-delete="${safeText(c.id)}">Delete</button></div>`).join("")||"<p>No collections or services added yet.</p>";box.querySelectorAll("[data-collection-edit]").forEach(b=>b.onclick=()=>{const c=state.collections.find(x=>x.id===b.dataset.collectionEdit);if(!c)return;document.getElementById("editCollectionId").value=c.id;document.getElementById("collectionName").value=c.name;document.getElementById("collectionDescription").value=c.description||"";document.getElementById("collectionFormTitle").textContent="Edit collection / service"});box.querySelectorAll("[data-collection-delete]").forEach(b=>b.onclick=()=>{if(confirm("Delete this collection / service?"))run(async()=>{await api("/api/collections/"+b.dataset.collectionDelete,{method:"DELETE"});await refresh();toast("Collection removed")})})}
function render(){
 document.getElementById("brandLogo").src=state.logo;
 document.getElementById("heroImage").src=state.heroImage;
 document.getElementById("storyImage").src=state.storyImage;
 document.getElementById("heroTitle").textContent=state.heroTitle;
 document.getElementById("heroText").textContent=state.heroText;
 document.getElementById("storyTitle").textContent=state.storyTitle;
 document.getElementById("storyText").textContent=state.storyText;
 document.getElementById("cat1").src=state.categoryImages?.[0]||state.products[1]?.image||state.heroImage;
 document.getElementById("cat2").src=state.categoryImages?.[1]||state.products[0]?.image||state.heroImage;
 document.getElementById("cat3").src=state.categoryImages?.[2]||state.products[7]?.image||state.heroImage;
 document.getElementById("cat4").src=state.categoryImages?.[3]||state.products[5]?.image||state.heroImage;
 const wa=whatsappUrl("jewellery collection");document.getElementById("headerWhatsapp").href=wa;
 document.getElementById("year").textContent=new Date().getFullYear();
 const localNumber=(state.whatsapp||"97433736605").replace(/\D/g,"");const phoneDisplay=localNumber.startsWith("974")?"+"+localNumber:"+974 "+localNumber;document.getElementById("footerPhone").textContent=phoneDisplay;document.getElementById("footerPhone").href="tel:"+phoneDisplay.replace(/\s/g,"");document.getElementById("footerHours").textContent=state.openingHours||"10:00 AM – 10:00 PM";document.getElementById("footerLocation").textContent=state.location||"Old Airport, Qatar";
 const videoSection=document.getElementById("companyVideoSection"),videoDisplay=document.getElementById("companyVideoDisplay");
 const videoUrl=(state.companyVideoUrl||"").trim();
 if(videoUrl){videoSection.classList.remove("hidden");document.getElementById("companyVideoHeading").textContent=state.companyVideoTitle||"Discover LALITH";let embed=`<video controls playsinline preload="metadata" src="${safeText(videoUrl)}"></video>`;videoDisplay.innerHTML=`<div class="company-video-frame">${embed}</div>`;}else{videoSection.classList.add("hidden");videoDisplay.innerHTML="";}
 const socialMap=state.socialLinks||{};const socialLabels={facebook:"Facebook",instagram:"Instagram",youtube:"YouTube",tiktok:"TikTok",snapchat:"Snapchat"};document.getElementById("socialLinksDisplay").innerHTML=Object.entries(socialLabels).filter(([k])=>socialMap[k]).map(([k,label])=>`<a href="${safeText(socialMap[k])}" target="_blank" rel="noopener noreferrer">${label}</a>`).join("");
 renderProducts();
 renderCollections();
}
function showAdmin(){document.getElementById("adminModal").classList.add("show");document.getElementById("loginView").classList.remove("hidden");document.getElementById("adminView").classList.add("hidden");document.getElementById("adminPassword").value="";document.getElementById("adminPassword").focus()}
function isAdmin(){return sessionStorage.getItem("lalith_admin_session")==="yes"}
function fillAdmin(){
 document.getElementById("editHeroTitle").value=state.heroTitle;document.getElementById("editHeroText").value=state.heroText;
 document.getElementById("editStoryTitle").value=state.storyTitle;document.getElementById("editStoryText").value=state.storyText;
 document.getElementById("whatsappNumber").value=state.whatsapp;document.getElementById("openingHoursInput").value=state.openingHours||"10:00 AM – 10:00 PM";document.getElementById("shopLocationInput").value=state.location||"Old Airport, Qatar";
 document.getElementById("companyVideoTitle").value=state.companyVideoTitle||"Discover LALITH";document.getElementById("companyVideoFile").value="";document.getElementById("companyVideoStatus").textContent=state.companyVideoUrl?"A company video is currently saved.":"No video uploaded yet.";renderAdminCollections();
 const socials=state.socialLinks||{};document.getElementById("socialFacebook").value=socials.facebook||"";document.getElementById("socialInstagram").value=socials.instagram||"";document.getElementById("socialYoutube").value=socials.youtube||"";document.getElementById("socialTiktok").value=socials.tiktok||"";document.getElementById("socialSnapchat").value=socials.snapchat||"";
}
const $=id=>document.getElementById(id);

async function api(path,options={}){
 const res=await fetch(path,options);
 const data=await res.json().catch(()=>({}));
 if(res.status===401&&path!=="/api/login")showAdmin();
 if(!res.ok)throw new Error(data.error||"Something went wrong");
 return data;
}
const send=(path,method,body)=>api(path,{method,headers:{"content-type":"application/json"},body:JSON.stringify(body)});
const upload=file=>api("/api/upload",{method:"POST",headers:{"content-type":file.type},body:file}).then(r=>r.url);
const uploadFrom=async id=>{const f=$(id).files[0];return f?upload(f):""};
async function run(task){try{await task()}catch(e){toast(e.message)}}
async function refresh(){state=await api("/api/site");render();if(!$("adminView").classList.contains("hidden")){renderAdminProducts();renderAdminCollections()}}
const saveSettings=async(changes,message)=>{await send("/api/settings","PUT",changes);await refresh();toast(message)};

function unlock(){$("loginView").classList.add("hidden");$("adminView").classList.remove("hidden");fillAdmin();renderAdminProducts()}
function renderAdminProducts(){
 const box=$("adminProductList");
 box.innerHTML=state.products.map(p=>`<div class="admin-row"><img src="${p.image}" alt=""><div><b>${safeText(p.name)}</b><small>${money(p.price)} • ${safeText(p.category||"Jewellery")}</small></div><button data-edit="${safeText(p.id)}">Edit</button><button data-delete="${safeText(p.id)}">Delete</button></div>`).join("")||"<p>No products yet.</p>";
 box.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editProduct(b.dataset.edit));
 box.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{if(confirm("Delete this product?"))run(async()=>{await api("/api/products/"+b.dataset.delete,{method:"DELETE"});await refresh();toast("Product deleted")})});
}
function clearProductForm(){["editProductId","pName","pPrice","pDetails","pImage"].forEach(id=>$(id).value="");$("pCategory").value="Gemstone Jewellery";$("productFormTitle").textContent="Add a new item";$("saveProduct").textContent="Save item"}
function editProduct(id){const p=state.products.find(x=>x.id===id);if(!p)return;$("editProductId").value=p.id;$("pName").value=p.name;$("pPrice").value=p.price;$("pDetails").value=p.details;$("pCategory").value=p.category;$("pImage").value="";$("productFormTitle").textContent="Edit existing item";$("saveProduct").textContent="Save changes";$("pName").scrollIntoView({behavior:"smooth",block:"center"})}
function clearCollectionForm(){["editCollectionId","collectionName","collectionDescription","collectionImage"].forEach(id=>$(id).value="");$("collectionFormTitle").textContent="Add a collection / service"}
async function openAdmin(){$("adminModal").classList.add("show");const s=await api("/api/session").catch(()=>({}));if(s.signedIn){await refresh();unlock()}else showAdmin()}

document.addEventListener("keydown",e=>{if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==="m"){e.preventDefault();$("adminTrigger").classList.add("show");toast("Admin access button is now available")}if(e.key==="Escape")$("adminModal").classList.remove("show")});
$("adminTrigger").onclick=openAdmin;
$("closeAdmin").onclick=()=>$("adminModal").classList.remove("show");
$("loginBtn").onclick=()=>run(async()=>{await send("/api/login","POST",{password:$("adminPassword").value});await refresh();unlock()});
$("adminPassword").addEventListener("keydown",e=>{if(e.key==="Enter")$("loginBtn").click()});
$("logoutBtn").onclick=()=>run(async()=>{await api("/api/logout",{method:"POST"});$("adminModal").classList.remove("show");$("adminView").classList.add("hidden");toast("Signed out")});
document.querySelectorAll(".admin-tabs button").forEach(btn=>btn.onclick=()=>{document.querySelectorAll(".admin-tabs button").forEach(x=>x.classList.toggle("active",x===btn));document.querySelectorAll(".tab-content").forEach(x=>x.classList.toggle("hidden",x.id!==btn.dataset.tab))});

$("saveProduct").onclick=()=>run(async()=>{
 const id=$("editProductId").value,old=state.products.find(p=>p.id===id);
 if(!$("pName").value.trim())return toast("Please enter a product name");
 const image=await uploadFrom("pImage")||old?.image||state.heroImage;
 await send("/api/products","POST",{id,name:$("pName").value,price:$("pPrice").value.trim(),category:$("pCategory").value,details:$("pDetails").value,image});
 currentFilter="All";document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter==="All"));
 clearProductForm();await refresh();toast(id?"Item updated":"New item added");
});
$("cancelEdit").onclick=clearProductForm;
$("saveDesign").onclick=()=>run(async()=>{
 const changes={heroTitle:$("editHeroTitle").value,heroText:$("editHeroText").value,storyTitle:$("editStoryTitle").value,storyText:$("editStoryText").value};
 for(const [input,key] of [["logoUpload","logo"],["heroUpload","heroImage"],["storyUpload","storyImage"]]){const url=await uploadFrom(input);if(url)changes[key]=url}
 const cats=[...state.categoryImages];for(let i=1;i<=4;i++){const url=await uploadFrom("catUpload"+i);if(url)cats[i-1]=url}
 changes.categoryImages=cats;
 await saveSettings(changes,"Website design updated");
 ["logoUpload","heroUpload","storyUpload","catUpload1","catUpload2","catUpload3","catUpload4"].forEach(id=>$(id).value="");
});
$("saveCompanyVideo").onclick=()=>run(async()=>{
 if(!$("companyVideoFile").files[0])return toast("Please choose a video file to upload");
 toast("Uploading video…");
 const url=await uploadFrom("companyVideoFile");
 await saveSettings({companyVideoUrl:url,companyVideoTitle:$("companyVideoTitle").value.trim()||"Discover LALITH"},"Company video saved");
 $("companyVideoStatus").textContent="A company video is currently saved.";
});
$("removeCompanyVideo").onclick=()=>run(async()=>{await saveSettings({companyVideoUrl:""},"Company video removed");$("companyVideoFile").value="";$("companyVideoStatus").textContent="No video uploaded."});
$("saveCollection").onclick=()=>run(async()=>{
 const id=$("editCollectionId").value,old=state.collections.find(c=>c.id===id);
 if(!$("collectionName").value.trim())return toast("Enter a collection or service name");
 if(!old&&!$("collectionImage").files[0])return toast("Please upload a collection image");
 const image=await uploadFrom("collectionImage")||old.image;
 await send("/api/collections","POST",{id,name:$("collectionName").value,description:$("collectionDescription").value,image});
 clearCollectionForm();await refresh();toast("Collection / service saved");
});
$("clearCollection").onclick=clearCollectionForm;
$("saveSocialLinks").onclick=()=>run(()=>saveSettings({socialLinks:Object.fromEntries(["Facebook","Instagram","Youtube","Tiktok","Snapchat"].map(n=>[n.toLowerCase(),$("social"+n).value.trim()]))},"Social media links saved"));
$("saveContact").onclick=()=>run(()=>saveSettings({whatsapp:$("whatsappNumber").value.replace(/\D/g,""),openingHours:$("openingHoursInput").value.trim()||"10:00 AM – 10:00 PM",location:$("shopLocationInput").value.trim()||"Old Airport, Qatar"},"Contact details saved"));
$("exportData").onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="lalith-website-backup.json";a.click();URL.revokeObjectURL(url);toast("Backup exported")};

// Copies a backup exported from the old single-file website into the database.
$("importData").onchange=e=>run(async()=>{
 const file=e.target.files[0];e.target.value="";if(!file)return;
 const data=JSON.parse(await file.text());
 if(!Array.isArray(data.products))return toast("This is not a website backup file");
 if(!confirm("Replace the website's products, collections and text with this backup?"))return;
 toast("Importing… please keep this page open");
 const cache=new Map();
 const store=async v=>{if(!v||!v.startsWith("data:"))return v;if(!cache.has(v))cache.set(v,await upload(await (await fetch(v)).blob()));return cache.get(v)};
 const changes={};
 for(const k of ["heroTitle","heroText","storyTitle","storyText","whatsapp","openingHours","location","companyVideoTitle","socialLinks"])if(k in data)changes[k]=data[k];
 for(const k of ["logo","heroImage","storyImage","companyVideoUrl"])if(data[k])changes[k]=await store(data[k]);
 if(data.categoryImages?.length===4)changes.categoryImages=await Promise.all(data.categoryImages.map(store));
 await send("/api/settings","PUT",changes);
 for(const p of state.products)await api("/api/products/"+p.id,{method:"DELETE"});
 for(const c of state.collections)await api("/api/collections/"+c.id,{method:"DELETE"});
 // New items are placed on top, so add in reverse to keep the order.
 for(const p of [...data.products].reverse())await send("/api/products","POST",{...p,image:await store(p.image)});
 for(const c of data.collections||[])await send("/api/collections","POST",{...c,image:await store(c.image)});
 await refresh();fillAdmin();toast("Backup imported");
});
$("searchProducts").oninput=renderProducts;
document.querySelectorAll(".filter").forEach(b=>b.onclick=()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));currentFilter=b.dataset.filter;renderProducts()});
run(async()=>{await refresh();if(location.pathname.startsWith("/admin"))await openAdmin()});

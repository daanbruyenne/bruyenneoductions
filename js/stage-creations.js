const scYear=document.querySelector("#sc-year");if(scYear)scYear.textContent=new Date().getFullYear();
const menuToggle=document.querySelector(".sc-menu-toggle");const nav=document.querySelector("#sc-nav");
if(menuToggle&&nav){menuToggle.addEventListener("click",()=>{const open=menuToggle.getAttribute("aria-expanded")==="true";menuToggle.setAttribute("aria-expanded",String(!open));nav.classList.toggle("is-open",!open);});nav.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{menuToggle.setAttribute("aria-expanded","false");nav.classList.remove("is-open");}));}
const modal=document.querySelector("#sc-modal");const formulaField=document.querySelector("#sc-formula");const status=document.querySelector("#sc-form-status");
function openForm(formula){if(!modal)return;if(formulaField)formulaField.value=formula||"";modal.classList.add("is-open");modal.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";const first=modal.querySelector('input[name="name"]');if(first)first.focus();}
function closeForm(){if(!modal)return;modal.classList.remove("is-open");modal.setAttribute("aria-hidden","true");document.body.style.overflow="";}
document.querySelectorAll("[data-formula]").forEach(button=>button.addEventListener("click",()=>openForm(button.dataset.formula)));
document.querySelectorAll("[data-open-form]").forEach(button=>button.addEventListener("click",()=>openForm("")));
document.querySelectorAll("[data-close-form]").forEach(button=>button.addEventListener("click",closeForm));
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeForm();});
const form=document.querySelector("#sc-form");
if(form)form.addEventListener("submit",async event=>{
  event.preventDefault();
  if(status)status.textContent="Je aanvraag wordt verwerkt…";
  const result=await window.BPBackend.submitForm(form,"stage-creations");
  if(result.ok){form.reset();if(status)status.textContent="Bedankt! Je aanvraag is ontvangen. We nemen contact met je op.";}
  else if(status)status.textContent=result.message;
});

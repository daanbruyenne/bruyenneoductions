const blYear=document.querySelector("#bl-year");if(blYear)blYear.textContent=new Date().getFullYear();
const modal=document.querySelector("#quote-modal");
const packageField=document.querySelector("#quote-package");
const quoteStatus=document.querySelector("#quote-status");
function openQuote(packageName){if(!modal)return;packageField.value=packageName||"Nog te bespreken";modal.classList.add("is-open");modal.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";const first=modal.querySelector('input[name="name"]');if(first)first.focus();}
function closeQuote(){if(!modal)return;modal.classList.remove("is-open");modal.setAttribute("aria-hidden","true");document.body.style.overflow="";}
document.querySelectorAll("[data-package]").forEach(button=>button.addEventListener("click",()=>openQuote(button.dataset.package)));
document.querySelectorAll("[data-open-quote]").forEach(button=>button.addEventListener("click",()=>openQuote(button.dataset.package)));
document.querySelectorAll("[data-close-quote]").forEach(button=>button.addEventListener("click",closeQuote));
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeQuote();});
const quoteForm=document.querySelector("#quote-form");
if(quoteForm)quoteForm.addEventListener("submit",async event=>{
  event.preventDefault();
  if(quoteStatus)quoteStatus.textContent="Je aanvraag wordt verwerkt…";
  const result=await window.BPBackend.submitForm(quoteForm,"bl-studios");
  if(result.ok){quoteForm.reset();if(quoteStatus)quoteStatus.textContent="Bedankt! Je aanvraag is ontvangen. We nemen contact met je op.";}
  else if(quoteStatus)quoteStatus.textContent=result.message;
});

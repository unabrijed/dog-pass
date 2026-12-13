// Enhanced sharing is optional. All guidance and source links are plain HTML.
const shareButton=document.getElementById('share')
if(shareButton){
  shareButton.hidden=false
  shareButton.addEventListener('click',async()=>{
    if(navigator.share){
      try{
        await navigator.share({title:'Dog Pass · Silent street dog guide',text:shareText,url:guideLink})
        return
      }catch(error){if(error.name==='AbortError')return}
    }
    try{
      await navigator.clipboard.writeText(guideLink)
      document.getElementById('message').textContent='Guide link copied. Send it to a friend.'
    }catch{
      document.getElementById('copyBox').hidden=false
      document.getElementById('url').select()
    }
  })
}

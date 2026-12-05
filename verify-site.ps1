param([string]$Root = $PSScriptRoot)
$ErrorActionPreference = 'Stop'
$port = 9237
$profile = Join-Path ([IO.Path]::GetTempPath()) ('nsubuga-browser-check-' + [guid]::NewGuid().ToString('N'))
$browser = Start-Process -FilePath 'C:\Program Files\Google\Chrome\Application\chrome.exe' -ArgumentList @('--headless=new','--disable-gpu','--no-first-run','--autoplay-policy=no-user-gesture-required',"--remote-debugging-port=$port",('--user-data-dir="'+$profile+'"'),'about:blank') -WindowStyle Hidden -PassThru
$socket = $null
try {
  $tabs=$null
  for($attempt=0;$attempt -lt 30;$attempt++) { try { $tabs=Invoke-RestMethod "http://127.0.0.1:$port/json"; break } catch { Start-Sleep -Milliseconds 200 } }
  if(!$tabs) { throw 'Chrome debugging endpoint did not start.' }
  $tab = $tabs | Where-Object type -eq 'page' | Select-Object -First 1
  $socket = New-Object System.Net.WebSockets.ClientWebSocket
  $socket.ConnectAsync([uri]$tab.webSocketDebuggerUrl,[Threading.CancellationToken]::None).GetAwaiter().GetResult()
  $script:commandId=0
  function Cdp([string]$Method,$Params=@{}) {
    $script:commandId++
    $thisId=$script:commandId
    $payload=@{id=$thisId;method=$Method;params=$Params} | ConvertTo-Json -Depth 30 -Compress
    $bytes=[Text.Encoding]::UTF8.GetBytes($payload)
    $socket.SendAsync([ArraySegment[byte]]::new($bytes),[Net.WebSockets.WebSocketMessageType]::Text,$true,[Threading.CancellationToken]::None).GetAwaiter().GetResult()
    do {
      $stream=New-Object IO.MemoryStream
      do {
        $buffer=New-Object byte[] 32768
        $timeout=New-Object Threading.CancellationTokenSource
        $timeout.CancelAfter(20000)
        $received=$socket.ReceiveAsync([ArraySegment[byte]]::new($buffer),$timeout.Token).GetAwaiter().GetResult()
        $stream.Write($buffer,0,$received.Count)
        $timeout.Dispose()
      } while(!$received.EndOfMessage)
      $message=[Text.Encoding]::UTF8.GetString($stream.ToArray()) | ConvertFrom-Json
      $stream.Dispose()
    } while($message.id -ne $thisId)
    if($message.error) { throw ($message.error | ConvertTo-Json -Compress) }
    return $message.result
  }
  function Js([string]$Expression) {
    $reply=Cdp 'Runtime.evaluate' @{expression=$Expression;returnByValue=$true;awaitPromise=$true}
    if($reply.exceptionDetails) { throw ($reply.exceptionDetails | ConvertTo-Json -Depth 10 -Compress) }
    return $reply.result.value
  }
  function Visit([string]$Page) {
    $url=([uri](Join-Path $Root $Page)).AbsoluteUri
    $null=Cdp 'Page.navigate' @{url=$url}
    Start-Sleep -Milliseconds 400
    $null=Js '(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));return true})()'
  }
  function Assert($Condition,[string]$Message) { if(!$Condition) { throw "FAIL: $Message" }; Write-Output "PASS: $Message" }
  $null=Cdp 'Emulation.setDeviceMetricsOverride' @{width=1440;height=1000;deviceScaleFactor=1;mobile=$false}
  Visit 'work.html'
  Assert ((Js 'document.querySelectorAll(".work-gallery-card").length') -eq 16) 'All 16 artworks are in the gallery'
  Assert (Js '[...document.querySelectorAll(".work-gallery-card img")].every(i=>i.complete&&i.naturalWidth>0)') 'All artwork files load'
  Assert ((Js 'document.querySelector("[data-work-gallery]").dataset.activeIndex') -eq '1') 'BODY&SOIL starts selected'
  Assert (Js '[...document.querySelectorAll(".work-gallery-card")].filter(card=>getComputedStyle(card).visibility==="visible").length===5') 'Five artwork cards are visible at rest'
  $workArtworkCenter=Js '(()=>{const r=document.querySelector("[data-current] .work-artwork").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()'
  $null=Cdp 'Input.dispatchMouseEvent' @{type='mouseMoved';x=$workArtworkCenter.x;y=$workArtworkCenter.y}
  Start-Sleep -Milliseconds 330
  Assert (Js '(()=>{const art=document.querySelector(".work-artwork.has-blob");return !!art&&parseFloat(art.style.getPropertyValue("--work-blob-scale"))>1.08&&!!art.querySelector(".work-blob-outline path")?.getAttribute("d")})()') 'Artwork hover grows the curved blob and outline'
  $null=Cdp 'Input.dispatchMouseEvent' @{type='mouseWheel';x=720;y=450;deltaY=120;deltaX=0}
  Start-Sleep -Milliseconds 750
  Assert ((Js 'document.querySelector("[data-work-gallery]").dataset.activeIndex') -eq '2') 'Mouse wheel advances to the next artwork'
  $null=Js 'document.querySelector("[data-work-gallery]").focus()'
  $null=Cdp 'Input.dispatchKeyEvent' @{type='keyDown';key='ArrowRight';code='ArrowRight';windowsVirtualKeyCode=39}
  Assert ((Js 'document.querySelector("[data-work-gallery]").dataset.activeIndex') -eq '3') 'Arrow keys navigate artworks'
  $null=Cdp 'Input.dispatchKeyEvent' @{type='keyDown';key='Home';code='Home';windowsVirtualKeyCode=36}
  Assert (Js '!document.querySelector(".work-gallery-controls") && !document.querySelector("[data-work-count]") && !document.querySelector("[data-work-progress]") && !document.querySelector(".skip")') 'Work counter, timeline and skip link are removed'
  $titles=Js '(()=>{const a=[];for(let i=0;i<16;i++){a.push(document.querySelector("[data-work-gallery]").dataset.activeIndex);document.querySelector("[data-work-gallery]").dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}))}return a})()'
  Assert (($titles | Select-Object -Unique).Count -eq 16) 'All 16 project slots are reachable'
  Assert ((Js 'document.querySelector("[data-work-gallery]").dataset.activeIndex') -eq '0') 'Gallery loops through all 16 artworks'
  $null=Js 'document.querySelector("[data-work-gallery]").dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}))'
  Assert (Js '!document.querySelector("[data-work-case]") && !document.querySelector(".work-artwork-dialog")') 'Separate case-study button and preview modal are removed'
  $destinations=Js '[...document.querySelectorAll(".work-artwork")].map(a=>a.getAttribute("href"))'
  Assert (($destinations | Select-Object -Unique).Count -eq 16) 'All 16 project slots have their own case-study URL'
  foreach($destination in $destinations) {
    Assert (Test-Path -LiteralPath (Join-Path $Root $destination)) "Case study exists: $destination"
    Visit $destination
    Assert (Js '!!document.querySelector(".case h1") && document.querySelector(".case-hero").naturalWidth>0') "Case-study heading and artwork load: $destination"
  }
  Visit 'work.html'
  $null=Js 'document.querySelectorAll(".work-artwork")[1].click()'
  Start-Sleep -Milliseconds 700
  Assert (Js 'location.pathname.endsWith("body-and-soil.html")') 'Clicking an artwork navigates directly to its case study'
  Visit 'work.html'
  Assert (Js 'document.querySelector("[data-sound-toggle]").getAttribute("aria-pressed")==="true" && document.querySelector("[data-sound-toggle]").getAttribute("aria-label")==="Mute interface sounds"') 'Interface sounds are enabled by default'
  $null=Js 'document.querySelector("[data-sound-toggle]").click()'
  Assert (Js 'document.querySelector("[data-sound-toggle]").getAttribute("aria-pressed")==="false" && document.querySelector("[data-sound-toggle]").getAttribute("aria-label")==="Enable interface sounds"') 'Sound control mutes interface sounds'
  $null=Js 'document.querySelector("[data-sound-toggle]").click()'
  Assert (Js 'document.querySelector("[data-sound-toggle]").getAttribute("aria-pressed")==="true" && typeof audioPlayer==="undefined"') 'Sound control re-enables effects without a music player'
  $reference=$null
  foreach($page in @('work.html','about.html','idea-box.html','contact.html','body-and-soil.html')) {
    Visit $page
    Assert (Js 'document.querySelectorAll(".about-background-stage").length===1 && document.querySelectorAll(".about-character-field span:not([data-background-extension])").length===8000 && !!document.querySelector(".about-character-field [data-background-extension]")') "Shared background and edge extension load on $page"
    $positions=Js 'JSON.stringify([".audio-indicator",".site-header nav",".header-location"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [Math.round(r.x*10)/10,Math.round(r.y*10)/10]}))'
    if(!$reference){$reference=$positions}
    Assert ($positions -eq $reference) "Header anchors match on $page"
    $null=Js 'window.scrollTo(0,400)'
    Assert ((Js 'JSON.stringify([".audio-indicator",".site-header nav",".header-location"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [Math.round(r.x*10)/10,Math.round(r.y*10)/10]}))') -eq $reference) "Header stays fixed while scrolling $page"
  }
  Visit 'about.html'
  $null=Js '(()=>{const g=[...document.querySelectorAll(".about-character-field span")].find(e=>{const r=e.getBoundingClientRect();return r.x>300&&r.x<800&&r.y>200&&r.y<600});const r=g.getBoundingClientRect();document.dispatchEvent(new PointerEvent("pointermove",{clientX:r.x+r.width/2,clientY:r.y+r.height/2,bubbles:true}))})()'
  Start-Sleep -Milliseconds 300
  Assert (Js 'document.querySelectorAll(".about-character-field [data-reactive]").length>0') 'About characters react near the pointer'
  $null=Cdp 'Emulation.setEmulatedMedia' @{features=@(@{name='prefers-reduced-motion';value='reduce'})}
  Start-Sleep -Milliseconds 400
  Assert ((Js 'document.querySelectorAll(".about-character-field [data-reactive]").length') -eq 0) 'Reduced motion restores the original background characters'
  $null=Cdp 'Emulation.setEmulatedMedia' @{features=@()}
  Assert (Js 'document.querySelector(".approach-link").getBoundingClientRect().top-document.querySelector(".about-statement h2").getBoundingClientRect().bottom>=23') 'Approach & Process has room beneath the About statement'
  Visit 'idea-box.html'
  $null=Cdp 'Input.dispatchMouseEvent' @{type='mouseMoved';x=550;y=370}
  Start-Sleep -Milliseconds 120
  Assert (Js 'document.querySelector(".idea-character-canvas").hasAttribute("data-reacting")') 'Idea Box background glyphs respond to the cursor'
  Assert (Js '(async()=>{const wheel=document.querySelector(".idea-project");const rows=[...wheel.querySelectorAll("li")];const projects=rows.filter(row=>!row.hasAttribute("aria-hidden"));const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));for(const row of projects){wheel.scrollTop=row.offsetTop+(row.offsetHeight-wheel.clientHeight)/2;await frame();if(!row.hasAttribute("data-centered"))return false;const viewport=wheel.getBoundingClientRect();for(const item of rows){const slot=item.getBoundingClientRect();if(slot.top<viewport.top||slot.bottom>viewport.bottom)continue;const label=item.firstElementChild.getBoundingClientRect();if(label.left<viewport.left-1||label.right>viewport.right+1)return false;}}return projects.length===9;})()') 'All nine Idea Box titles center and angled labels fit the wheel width'
  $null=Cdp 'Emulation.setDeviceMetricsOverride' @{width=390;height=844;deviceScaleFactor=1;mobile=$true}
  $mobileAnchors=$null
  foreach($mobilePage in @('work.html','about.html','idea-box.html','contact.html','body-and-soil.html')) {
    Visit $mobilePage
    Assert (Js '(() => { const inquiry = document.querySelector(".header-inquiry"); return (!inquiry || getComputedStyle(inquiry).display === "none") && getComputedStyle(document.querySelector(".site-header nav")).display === "block"; })()') "Mobile header uses the three-column Figma layout: $mobilePage"
    $anchors=Js 'JSON.stringify([".audio-indicator",".site-header nav",".header-location"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [Math.round(r.left),Math.round(r.top)]}))'
    if(!$mobileAnchors){$mobileAnchors=$anchors}
    Assert ($anchors -eq $mobileAnchors) "Mobile header positions match: $mobilePage"
    Assert (Js 'document.querySelector(".header-location").getBoundingClientRect().right<=innerWidth && !!document.querySelector(".sound-icon")') "Mobile header fits and sound control loads: $mobilePage"
  }
  Visit 'index.html'
  Assert (Js 'document.querySelector(".home-portrait").naturalWidth===854 && /^EAT \d{2}:\d{2}$/.test(document.querySelector("[data-clock]").textContent)') 'Homepage portrait and live Kampala clock load'
  Assert (Js '(()=>{const menu=document.querySelector(".home-menu"),button=document.querySelector(".home-menu-toggle");button.click();return menu.open&&button.getAttribute("aria-expanded")==="true"&&menu.querySelector("a[href=\"work.html\"]").getClientRects().length>0})()') 'Homepage navigation opens from the right corner'
  $null=Js 'document.querySelector(".home-menu").close()'
  $shot=Cdp 'Page.captureScreenshot' @{format='png';captureBeyondViewport=$false}
  [IO.File]::WriteAllBytes((Join-Path $Root 'mobile-header-preview.png'),[Convert]::FromBase64String($shot.data))
  $null=Cdp 'Emulation.setTouchEmulationEnabled' @{enabled=$true;maxTouchPoints=1}
  Visit 'work.html'
  $null=Cdp 'Input.dispatchTouchEvent' @{type='touchStart';touchPoints=@(@{x=190;y=400})}
  $null=Cdp 'Input.dispatchTouchEvent' @{type='touchMove';touchPoints=@(@{x=190;y=180})}
  $null=Cdp 'Input.dispatchTouchEvent' @{type='touchEnd';touchPoints=@()}
  Assert ((Js 'Number(document.querySelector("[data-work-gallery]").dataset.activeIndex)') -gt 1) 'Touch swiping advances the mobile gallery'
  Assert (Js 'document.documentElement.scrollWidth<=innerWidth') 'Mobile gallery fits without horizontal overflow'
  $null=Cdp 'Emulation.setEmulatedMedia' @{features=@(@{name='prefers-reduced-motion';value='reduce'})}
  Assert (Js '!!document.querySelector(".sound-icon")') 'Sound control remains available with reduced motion enabled'
  Visit 'contact.html'
  Assert (Js 'document.querySelector(".contact-stamp img").naturalWidth > 0 && getComputedStyle(document.querySelector(".contact-stamp")).clipPath.includes("#contact-postcard-cutout")') 'Contact portrait uses the postcard cutout'
  Assert (Js 'document.querySelector(".contact-letter a.contact-send").getAttribute("href") === "mailto:hello@nsubugajp.com" && !document.querySelector(".contact-letter :is(form, input, textarea)")') 'Contact letter shows a direct email link without form fields'
  $allPages=Get-ChildItem -LiteralPath $Root -Filter '*.html' -File
  foreach($localPage in $allPages) {
    $markup=[IO.File]::ReadAllText($localPage.FullName)
    Assert ($markup.Contains('src="about-background.js"') -and $markup.Contains('src="about-interaction.js"') -and $markup.Contains('href="about-motion.css"')) "Shared background assets included: $($localPage.Name)"
  }
  Write-Output 'All browser checks passed.'
} finally {
  if($socket) { $socket.Dispose() }
  if($browser -and !$browser.HasExited) { Stop-Process -Id $browser.Id -ErrorAction SilentlyContinue }
}

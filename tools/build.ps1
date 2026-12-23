# Builds every page of the site from the files in this folder.
# Run:  powershell -ExecutionPolicy Bypass -File tools\build.ps1
#
# Edit layout.html, pages\*.html, product.html or products.json, then run this again.
# Changes made directly to the built pages are lost on the next run.

$ErrorActionPreference = 'Stop'
$tools = $PSScriptRoot
$site = Split-Path $tools
$utf8 = New-Object Text.UTF8Encoding $false
$inv = [Globalization.CultureInfo]::InvariantCulture
$sign = [string][char]0x20A6

$written = 0
$ExampleRate = 24                 # yearly %, used for the month-by-month tables
$CompareRates = 18, 24, 30        # yearly %, shown side by side
$Terms = 3, 6, 9, 12, 18, 24, 36  # months

function Read-Text($path) { [IO.File]::ReadAllText($path, $utf8).Replace("`r`n", "`n") }
function Save-Text($path, $text) {
  # Leave a file alone when nothing in it changed.
  if ([IO.File]::Exists($path) -and [IO.File]::ReadAllText($path, $utf8) -ceq $text) { return }
  $script:written++
  [void][IO.Directory]::CreateDirectory((Split-Path $path))
  [IO.File]::WriteAllText($path, $text, $utf8)
}
function Format-Naira([double]$n) { $sign + [math]::Round($n, 0, 'AwayFromZero').ToString('N0', $inv) }
function Protect-Html($s) { [Net.WebUtility]::HtmlEncode($s).Replace('&#39;', '&#8217;') }
function Get-Monthly([double]$amount, [double]$rate, [int]$months) {
  $r = $rate / 1200
  $amount * $r / (1 - [math]::Pow(1 + $r, -$months))
}

$layout = Read-Text "$tools\layout.html"
$home_ = Read-Text "$tools\pages\index.html"

function Get-Section($id) {
  $m = [regex]::Match($home_, '(?s)[ ]{4}<section [^>]*id="' + $id + '".*?\n[ ]{4}</section>')
  if (-not $m.Success) { throw "Section $id not found in pages\index.html" }
  $m.Value
}

# Puts content in the layout. Pages in a subfolder get ../ paths.
# Offers the smaller copies in photos/small, so a phone does not download the full photo.
# Write sizes="..." on the image in the source page when it is not about half the screen wide.
function Add-SmallCopies($name, $rest) {
  $copies = foreach ($w in 480, 800) { if ([IO.File]::Exists("$site\assets\image\photos\small\$name-$w.webp")) { "./assets/image/photos/small/$name-$w.webp ${w}w" } }
  $full = "<img src=`"./assets/image/photos/$name.webp`""
  if (-not $copies -or $rest -notmatch ' width="(\d+)"') { return "$full$rest>" }
  $set = (@($copies) + "./assets/image/photos/$name.webp $($Matches[1])w") -join ', '
  $sizes = ''; if ($rest -notmatch ' sizes=') { $sizes = ' sizes="(max-width: 50rem) 100vw, 50vw"' }
  "$full srcset=`"$set`"$sizes$rest>"
}

# A page loads one of these scripts only when it contains the matching id.
$PageScripts = [ordered]@{
  'contact-form' = 'contact.js'
  'finder-results' = 'finder.js'
  'compare-rows' = 'compare.js'
  'apply-form' = 'apply.js'
  'fees-form' = 'fees-planner.js'
  'planner-form' = 'savings-planner.js'
  'calc-form' = 'loan-calculator.js'
  'dash-rows' = 'dashboard.js'
}

function Save-Page($file, $title, $description, $content, $robots) {
  $content = [regex]::Replace($content, '\{\{section:([a-z-]+)\}\}', { param($m) Get-Section $m.Groups[1].Value })
  $tag = ($PageScripts.Keys | Where-Object { $content.Contains("id=`"$_`"") } | ForEach-Object { "  <script src=`"./script/$($PageScripts[$_])`" defer></script>" }) -join "`n"
  $style = ''; if ($content.Contains('id="dash-rows"')) { $style = "  <link rel=`"stylesheet`" href=`"./style/dashboard.css`" />`n" }
  $robotsTag = ''; if ($robots) { $robotsTag = "  <meta name=`"robots`" content=`"$robots`" />`n" }
  $page = $layout.Replace('{{styles}}', $style).Replace('{{robots}}', $robotsTag).Replace('{{title}}', $title).Replace('{{description}}', $description).Replace('{{scripts}}', $tag).Replace('{{content}}', $content.TrimEnd())
  $page = [regex]::Replace($page, '<img src="\./assets/image/photos/([^"/]+)\.webp"([^>]*)>', { param($m) Add-SmallCopies $m.Groups[1].Value $m.Groups[2].Value })
  $page = $page.Replace('loading="lazy" />', 'loading="lazy" decoding="async" />')
  if ($file.Contains('/')) { $page = $page.Replace('="./', '="../').Replace(', ./assets/', ', ../assets/') }
  Save-Text "$site\$file" $page
}

# ---------- Amounts with a printable table ----------
$loanAmounts = @(1..20 | ForEach-Object { $_ * 50000 }) + @(11..30 | ForEach-Object { $_ * 100000 }) + @(13..20 | ForEach-Object { $_ * 250000 }) + @(11..20 | ForEach-Object { $_ * 500000 })
$goalAmounts = @(1..20 | ForEach-Object { $_ * 50000 }) + @(6..20 | ForEach-Object { $_ * 200000 }) + @(9..20 | ForEach-Object { $_ * 500000 })
$feeAmounts = @(1..10 | ForEach-Object { $_ * 20000 }) + @(5..20 | ForEach-Object { $_ * 50000 }) + @(11..17 | ForEach-Object { $_ * 100000 })

function Get-Slug($text) { ([regex]::Replace($text.ToLower(), '[^a-z0-9]+', '-')).Trim('-') }

# ---------- Products ----------
$json = Read-Text "$tools\products.json"
$products = $json | ConvertFrom-Json
foreach ($p in $products) {
  foreach ($field in 'id', 'name', 'kind', 'image', 'width', 'height', 'best', 'lead', 'who', 'uses', 'ask') {
    if (-not $p.$field) { throw "products.json: '$($p.id)' has no '$field'" }
  }
  if ('savings', 'loan', 'abroad' -notcontains $p.kind) { throw "products.json: '$($p.id)' has an unknown kind '$($p.kind)'" }
  if (-not [IO.File]::Exists("$site\assets\image\$($p.image)")) { throw "products.json: the image for '$($p.id)' does not exist" }
}
$questions = foreach ($m in [regex]::Matches((Read-Text "$tools\pages\help.html"), '<details><summary>(.*?)</summary><p>(.*?)</p></details>')) {
  $answer = [Net.WebUtility]::HtmlDecode(($m.Groups[2].Value -replace '<[^>]+>', ''))
  "  " + (ConvertTo-Json ([ordered]@{ id = (Get-Slug $m.Groups[1].Value); question = $m.Groups[1].Value; answer = $answer }) -Compress)
}
$termList = foreach ($m in [regex]::Matches((Read-Text "$tools\pages\money-terms.html"), '<dt id="(.*?)">(.*?)</dt><dd>(.*?)</dd>')) {
  "  " + (ConvertTo-Json ([ordered]@{ id = $m.Groups[1].Value; name = $m.Groups[2].Value; meaning = $m.Groups[3].Value }) -Compress)
}
Save-Text "$site\script\data.js" @"
/* Built from tools/products.json and tools/pages/help.html and money-terms.html. Edit those files, then run tools/build.ps1. */
const EDFIN_PRODUCTS = $($json.Trim());
const EDFIN_QUESTIONS = [
$($questions -join ",`n")
];
const EDFIN_TERMS = [
$($termList -join ",`n")
];
const EDFIN_TABLES = {
  rate: $ExampleRate,
  loan: [$($loanAmounts -join ', ')],
  savings: [$($goalAmounts -join ', ')],
  fees: [$($feeAmounts -join ', ')],
};

"@.Replace("`r`n", "`n")

$template = Read-Text "$tools\product.html"
$parents = @{ savings = 'savings.html', 'Savings'; loan = 'loans.html', 'Loans'; abroad = 'study-abroad.html', 'Study abroad' }
$toolFor = @{ savings = '{{section:planner}}'; loan = '{{section:calculator}}'; abroad = '' }
function Get-Items($list) { ($list | ForEach-Object { "              <li>$(Protect-Html $_)</li>" }) -join "`n" }

foreach ($p in $products) {
  $related = foreach ($o in ($products | Where-Object { $_.id -ne $p.id } | Sort-Object { $_.kind -ne $p.kind })) {
    "            <li>`n              <img src=`"./assets/image/$($o.image)`" width=`"$($o.width)`" height=`"$($o.height)`" alt=`"`" sizes=`"(max-width: 30rem) 82vw, 24rem`" loading=`"lazy`" />`n              <h3><a href=`"./products/$($o.id).html`">$(Protect-Html $o.name)</a></h3>`n              <p>$(Protect-Html $o.lead)</p>`n            </li>"
  }
  $body = $template.Replace('{{id}}', $p.id).Replace('{{tool}}', $toolFor[$p.kind]).Replace('{{name}}', (Protect-Html $p.name)).Replace('{{lead}}', (Protect-Html $p.lead)).Replace('{{image}}', $p.image).Replace('{{width}}', $p.width).Replace('{{height}}', $p.height).Replace('{{alt}}', (Protect-Html $p.alt)).Replace('{{parent}}', $parents[$p.kind][0]).Replace('{{parentname}}', $parents[$p.kind][1]).Replace('{{uses}}', (Get-Items $p.uses)).Replace('{{who}}', (Get-Items $p.who)).Replace('{{ask}}', (Get-Items $p.ask)).Replace('{{related}}', ($related -join "`n"))
  Save-Page "products/$($p.id).html" "$(Protect-Html $p.name) | EdFin" (Protect-Html $p.lead) $body
}

# ---------- Hand-written pages ----------
$compare = foreach ($p in $products) {
  $n = Protect-Html $p.name
  "              <tr role=`"row`" data-kind=`"$($p.kind)`">`n                <th role=`"rowheader`" scope=`"row`"><a href=`"./products/$($p.id).html`">$n</a></th>`n                <td role=`"cell`" data-label=`"Best for`">$(Protect-Html $p.best)</td>`n                <td role=`"cell`" data-label=`"Who it is for`">$(Protect-Html ($p.who -join ', '))</td>`n                <td role=`"cell`" data-label=`"Compare`"><label><input type=`"checkbox`" value=`"$($p.id)`" aria-label=`"Compare $n`" /></label></td>`n              </tr>"
}
foreach ($f in Get-ChildItem "$tools\pages\*.html") {
  $head, $body = (Read-Text $f.FullName) -split "`n`n", 2
  $meta = @{}
  foreach ($line in $head -split "`n") { $k, $v = $line -split ': ', 2; $meta[$k] = $v }
  # Every help question gets an id made from its words, so other pages can link to it.
  if ($f.Name -eq 'help.html') {
    $faq = @($questions | ForEach-Object { $q = $_ | ConvertFrom-Json; [ordered]@{ '@type' = 'Question'; name = $q.question; acceptedAnswer = [ordered]@{ '@type' = 'Answer'; text = $q.answer } } })
    $faqJson = ConvertTo-Json ([ordered]@{ '@context' = 'https://schema.org'; '@type' = 'FAQPage'; mainEntity = $faq }) -Depth 6 -Compress
    $body = [regex]::Replace($body, '<details><summary>(.*?)</summary>', { param($m) "<details id=`"$(Get-Slug $m.Groups[1].Value)`"><summary>$($m.Groups[1].Value)</summary>" })
    $body = $body.TrimEnd() + "`n    <script type=`"application/ld+json`">$faqJson</script>`n"
  }
  Save-Page $f.Name $meta.title $meta.description $body.Replace('{{compare-rows}}', ($compare -join "`n")) $meta.robots
}

# ---------- Printable tables ----------
function Get-Nav($amounts, $i, $kind) {
  $links = ''
  if ($i -gt 0) { $links += "          <a class=`"button button-ghost`" href=`"./tables/$kind-$($amounts[$i-1]).html`">See $(Format-Naira $amounts[$i-1])</a>`n" }
  $links += "          <a class=`"button button-ghost`" href=`"./tables/index.html`">All tables</a>`n"
  if ($i -lt $amounts.Count - 1) { $links += "          <a class=`"button button-ghost`" href=`"./tables/$kind-$($amounts[$i+1]).html`">See $(Format-Naira $amounts[$i+1])</a>`n" }
  "        <nav class=`"table-nav`" aria-label=`"Other amounts`">`n$links        </nav>"
}
function Add-Row($sb, $cells) {
  [void]$sb.Append("              <tr>`n                <th scope=`"row`">$($cells[0])</th>`n")
  for ($c = 1; $c -lt $cells.Count; $c++) { [void]$sb.Append("                <td>$($cells[$c])</td>`n") }
  [void]$sb.Append("              </tr>`n")
}
function Get-TableTop($caption, $columns, $label) {
  $ths = ($columns | ForEach-Object { "                <th scope=`"col`">$_</th>" }) -join "`n"
  "          <div class=`"table-scroll table-open`" tabindex=`"0`" role=`"region`" aria-label=`"$label`">`n            <table>`n              <caption><span>$caption</span></caption>`n              <thead>`n              <tr>`n$ths`n              </tr>`n              </thead>`n              <tbody>`n"
}
$tableEnd = "              </tbody>`n            </table>`n          </div>`n"

for ($i = 0; $i -lt $loanAmounts.Count; $i++) {
  $a = $loanAmounts[$i]; $n = Format-Naira $a
  $sb = New-Object Text.StringBuilder
  [void]$sb.Append(@"
    <section class="page-top page-top-plain">
      <div class="wrap">
        <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="./index.html">Home</a></li><li><a href="./tables/index.html">Printable tables</a></li><li aria-current="page">Repaying a $n loan</li></ol></nav>
        <h1>Repaying a $n loan</h1>
        <p>These are example calculations, not loan offers. Ask EdFin which amounts, rates and fees apply to you.</p>
        <div class="actions">
          <a class="button button-lime" href="./loans.html?amount=$a#calculator">Use my own rate</a>
          <button class="button button-outline" type="button" data-print>Print this page</button>
          <button class="button button-outline needs-js" type="button" data-table-csv>Download as CSV</button>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="wrap">
        <div>
          <h2>Month by month</h2>
          <p>Example rate: $ExampleRate% a year on a reducing balance. Fees are not included.</p>
        </div>
        <div class="table-block" data-tabs aria-label="Repayment time">

"@)
  foreach ($t in $Terms) {
    $m = Get-Monthly $a $ExampleRate $t
    [void]$sb.Append("          <div class=`"tab-panel`" data-tab=`"$t months`">`n")
    [void]$sb.Append((Get-TableTop "$t months: repay $(Format-Naira $m) a month, $(Format-Naira ($m * $t)) in total" ('Month', 'Repayment', 'Interest', 'Loan repaid', 'Left to repay') "$t month schedule"))
    $left = [double]$a
    for ($k = 1; $k -le $t; $k++) {
      $int = $left * $ExampleRate / 1200
      $left = [math]::Max($left + $int - $m, 0)
      Add-Row $sb ($k, (Format-Naira $m), (Format-Naira $int), (Format-Naira ($m - $int)), (Format-Naira $left))
    }
    [void]$sb.Append($tableEnd + "          </div>`n")
  }
  [void]$sb.Append("        </div>`n        <div class=`"table-block`">`n          <h2>Compare example rates</h2>`n          <p>The monthly repayment on $n at three yearly rates.</p>`n")
  [void]$sb.Append((Get-TableTop "Monthly repayment on $n" (@('Months') + @($CompareRates | ForEach-Object { "$_% a year" })) 'Rates compared'))
  for ($t = 1; $t -le 36; $t++) { Add-Row $sb (@($t) + @($CompareRates | ForEach-Object { Format-Naira (Get-Monthly $a $_ $t) })) }
  [void]$sb.Append($tableEnd + "        </div>`n" + (Get-Nav $loanAmounts $i 'loan') + "`n      </div>`n    </section>")
  Save-Page "tables/loan-$a.html" "Repaying a $n loan | EdFin" "Example monthly repayments on a $n loan over 3 to 36 months." $sb.ToString()
}

for ($i = 0; $i -lt $goalAmounts.Count; $i++) {
  $a = $goalAmounts[$i]; $n = Format-Naira $a
  $sb = New-Object Text.StringBuilder
  [void]$sb.Append(@"
    <section class="page-top page-top-plain">
      <div class="wrap">
        <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="./index.html">Home</a></li><li><a href="./tables/index.html">Printable tables</a></li><li aria-current="page">Saving $n</li></ol></nav>
        <h1>Saving $n</h1>
        <p>Find the time you have, then read across. Interest is not included.</p>
        <div class="actions">
          <a class="button button-lime" href="./savings.html?goal=$a&amp;saved=0#planner">Plan this goal</a>
          <button class="button button-outline" type="button" data-print>Print this page</button>
          <button class="button button-outline needs-js" type="button" data-table-csv>Download as CSV</button>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="wrap">

"@)
  [void]$sb.Append((Get-TableTop "How much to save to reach $n" ('Months', 'Each month', 'Each week', 'Each day') 'Savings plan'))
  for ($t = 1; $t -le 60; $t++) { Add-Row $sb ($t, (Format-Naira ([math]::Ceiling($a / $t))), (Format-Naira ([math]::Ceiling($a * 12 / ($t * 52)))), (Format-Naira ([math]::Ceiling($a * 12 / ($t * 365))))) }
  [void]$sb.Append($tableEnd + (Get-Nav $goalAmounts $i 'savings') + "`n      </div>`n    </section>")
  Save-Page "tables/savings-$a.html" "Saving $n | EdFin" "How much to save each month or week to reach $n in 1 to 60 months." $sb.ToString()
}

# School fees plans: 12 equal savings (May to April) cover three terms of fees.
$FeeRise = 10   # example yearly rise, %
$feeMonths = 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March', 'April'
$feesDue = 'September', 'January', 'April'

for ($i = 0; $i -lt $feeAmounts.Count; $i++) {
  $a = $feeAmounts[$i]; $n = Format-Naira $a
  $sb = New-Object Text.StringBuilder
  [void]$sb.Append(@"
    <section class="page-top page-top-plain">
      <div class="wrap">
        <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="./index.html">Home</a></li><li><a href="./tables/index.html">Printable tables</a></li><li aria-current="page">School fees of $n a term</li></ol></nav>
        <h1>School fees of $n a term</h1>
        <p>A three-year savings plan. It assumes fees are due in September, January and April, and rise by $FeeRise% each year.</p>
        <div class="actions">
          <a class="button button-lime" href="./fees.html?fee=$a&amp;children=1#fees-planner">Plan with my own fees</a>
          <button class="button button-outline" type="button" data-print>Print this page</button>
          <button class="button button-outline needs-js" type="button" data-table-csv>Download as CSV</button>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="wrap">
        <div>
          <h2>How many children?</h2>
          <p>Fees are for each child. The $FeeRise% rise is an example, and interest is not included.</p>
        </div>
        <div class="table-block" data-tabs aria-label="Number of children">

"@)
  for ($c = 1; $c -le 4; $c++) {
    $label = "$c children"; if ($c -eq 1) { $label = '1 child' }
    [void]$sb.Append("          <div class=`"tab-panel`" data-tab=`"$label`">`n")
    for ($y = 1; $y -le 3; $y++) {
      $term = $a * $c * [math]::Pow(1 + $FeeRise / 100, $y - 1)
      $save = $term / 4; $left = 0
      [void]$sb.Append((Get-TableTop "Year $y, ${label}: save $(Format-Naira $save) a month for $(Format-Naira ($term * 3)) of fees" ('Month', 'Save', 'Fees due', 'Left after') "Year $y plan for $label"))
      foreach ($month in $feeMonths) {
        $due = 0; if ($feesDue -contains $month) { $due = $term }
        $left += $save - $due
        $dueText = 'None'; if ($due) { $dueText = Format-Naira $due }
        Add-Row $sb ($month, (Format-Naira $save), $dueText, (Format-Naira ([math]::Max($left, 0))))
      }
      [void]$sb.Append($tableEnd)
    }
    [void]$sb.Append("          </div>`n")
  }
  [void]$sb.Append("        </div>`n" + (Get-Nav $feeAmounts $i 'fees') + "`n      </div>`n    </section>")
  Save-Page "tables/fees-$a.html" "School fees of $n a term | EdFin" "A three-year monthly savings plan for school fees of $n a term, for one to four children." $sb.ToString()
}

function Get-Picker($amounts, $kind, $id, $title, $text, $button) {
  $options = ($amounts | ForEach-Object { "                <option value=`"$kind-$_.html`">$(Format-Naira $_)</option>" }) -join "`n"
  $links = ($amounts | ForEach-Object { "            <li><a href=`"./tables/$kind-$_.html`">$(Format-Naira $_)</a></li>" }) -join "`n"
  "    <section class=`"section`" id=`"$id-tables`">`n      <div class=`"wrap`">`n        <h2>$title</h2>`n        <p>$text</p>`n        <form class=`"picker`" data-picker>`n          <div class=`"field`">`n            <label for=`"$id-amount`">Amount</label>`n            <select id=`"$id-amount`">`n$options`n            </select>`n          </div>`n          <button class=`"button`" type=`"submit`">$button</button>`n        </form>`n        <details>`n          <summary>See every amount</summary>`n          <ul class=`"amount-links`">`n$links`n          </ul>`n        </details>`n      </div>`n    </section>"
}
$index = "    <section class=`"page-top page-top-plain`">`n      <div class=`"wrap`">`n        <h1>Printable money tables</h1>`n        <p>Choose an amount to see every repayment or savings step on one page.</p>`n      </div>`n    </section>`n"
$index += (Get-Picker $loanAmounts 'loan' 'loan' 'Loan repayments' 'The rates are examples, not EdFin offers.' 'See loan table') + "`n"
$index += (Get-Picker $goalAmounts 'savings' 'savings' 'Savings goals' 'See what to save each month or week.' 'See savings table').Replace('class="section"', 'class="section band"') + "`n"
$index += (Get-Picker $feeAmounts 'fees' 'fees' 'School fees plans' 'The amount is the fee for one child, for one term.' 'See fees plan')
Save-Page 'tables/index.html' 'Printable loan and savings tables | EdFin' 'Look up example loan repayments and savings plans by amount.' $index

# ---------- Check every local link, then count lines ----------
$pages = Get-ChildItem $site -Recurse -Filter *.html | Where-Object { $_.FullName -notlike "$tools*" -and $_.FullName -notlike "$site\tests\*" -and $_.FullName -notlike "$site\style\*" }
$seen = @{}; $bad = 0; $titles = @{}
foreach ($f in $pages) {
  $text = Read-Text $f.FullName
  $title = [regex]::Match($text, '<title>(.*?)</title>').Groups[1].Value
  if (-not $title -or $text -notmatch '<meta name="description" content="[^"]') { Write-Output "Missing title or description in $($f.Name)"; $bad++ }
  if ($titles.ContainsKey($title)) { Write-Output "$($f.Name) has the same title as $($titles[$title])"; $bad++ } else { $titles[$title] = $f.Name }
  if ($text -match '\{\{') { Write-Output "Unfilled slot in $($f.Name)"; $bad++ }
  foreach ($m in [regex]::Matches($text, '<img[^>]*>')) {
    if ($m.Value -notmatch ' alt="' -or $m.Value -notmatch ' width="\d' -or $m.Value -notmatch ' height="\d') { Write-Output "Image without alt text or a size in $($f.Name): $($m.Value)"; $bad++ }
  }
  foreach ($m in [regex]::Matches($text, ' srcset="([^"]+)"')) {
    foreach ($copy in $m.Groups[1].Value -split ', ') {
      $target = [IO.Path]::GetFullPath((Join-Path $f.DirectoryName ($copy -split ' ')[0]))
      if (-not [IO.File]::Exists($target)) { Write-Output "Missing photo in $($f.Name): $copy"; $bad++ }
    }
  }
  $repeated = [regex]::Matches($text, ' id="([^"]+)"') | ForEach-Object { $_.Groups[1].Value } | Group-Object | Where-Object { $_.Count -gt 1 }
  foreach ($r in $repeated) { Write-Output "Repeated id in $($f.Name): $($r.Name)"; $bad++ }
  foreach ($m in [regex]::Matches($text, '(?:href|src)="(?!https?:|mailto:|tel:)([^"]+)"')) {
    $path, $frag = $m.Groups[1].Value -split '#', 2
    $path = ($path -split '\?')[0]
    $target = $f.FullName
    if ($path) { $target = [IO.Path]::GetFullPath((Join-Path $f.DirectoryName ([uri]::UnescapeDataString($path)))) }
    $key = "$target#$frag"
    if ($seen.ContainsKey($key)) { continue }
    $seen[$key] = $true
    $ok = [IO.File]::Exists($target)
    if ($ok -and $frag) { $ok = (Read-Text $target).Contains("id=`"$frag`"") }
    if (-not $ok) { Write-Output "Broken link in $($f.Name): $($m.Groups[1].Value)"; $bad++ }
  }
}
$count = 0
Get-ChildItem $site -Recurse -Include *.html, *.css, *.js | Where-Object { $_.FullName -notlike "$tools*" -and $_.FullName -notlike "$site\tests\*" } | ForEach-Object { $count += [IO.File]::ReadAllLines($_.FullName).Length }
if ($bad) { $code = 1 } else { $code = 0 }
Write-Output "$($pages.Count) pages, $written files updated, $bad problems, $count lines"
exit $code

$Extensions = "*.md", "*.js", "*.html", "*.json", "*.ts", "*.css", "*.tsx"
$ExcludeList = "node_modules", "package-lock.json", "secret.txt"

Get-ChildItem -Path . -Include $Extensions -Recurse | 
    Where-Object { 
        $item = $_
        # Check if the file path contains any of the excluded names
        -not ($ExcludeList | Where-Object { $item.FullName -like "*$_*" })
    } | 
    ForEach-Object {
        "=== Start of File: $($_.FullName) ==="
        Get-Content $_.FullName
        "=== End of File ==="
        "" 
    } | Out-File -FilePath "all.txt" -Encoding utf8
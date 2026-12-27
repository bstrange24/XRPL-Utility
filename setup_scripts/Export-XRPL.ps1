# ============================================
# XRPL-Utility Project Exporter
# ============================================

$SourceFolder = "C:\Users\SHOWHEY\Documents\BILLY\Xrpl-Util\XRPL-Utility"

$OutputFile = Join-Path $env:USERPROFILE "Desktop\XRPL-Utility-Source.txt"

# File extensions to include
$Extensions = @(
    ".py", ".js", ".jsx", ".ts", ".tsx",
    ".json", ".html", ".css", ".scss",
    ".md", ".txt", ".xml", ".yaml", ".yml",
    ".ps1", ".bat", ".sh",
    ".cs", ".cpp", ".c", ".h",
    ".sql", ".toml", ".ini", ".config"
)

# Directories to exclude
$ExcludedFolders = @(
    "node_modules",
    ".git",
    ".venv",
    "venv",
    "__pycache__",
    "dist",
    "build",
    "coverage",
    ".next",
    ".cache"
)

# Sensitive filenames to exclude
$ExcludedNames = @(
    ".env",
    ".env.local",
    ".env.production",
    ".env.development",
    "secrets.json",
    "credentials.json",
    "id_rsa",
    "id_ed25519"
)

if (-not (Test-Path -LiteralPath $SourceFolder -PathType Container)) {
    Write-Error "Project folder not found: $SourceFolder"
    return
}

$Files = @(
    Get-ChildItem -LiteralPath $SourceFolder -Recurse -File |
    Where-Object {
        $File = $_

        $RelativePath = $File.FullName.Substring(
            $SourceFolder.Length
        ).TrimStart('\')

        $PathParts = $RelativePath -split '\\'

        $BlockedFolder = @(
            $PathParts |
            Where-Object { $_ -in $ExcludedFolders }
        ).Count -gt 0

        $AllowedExtension = $File.Extension -in $Extensions

        $SensitiveFile = (
            $File.Name -in $ExcludedNames -or
            $File.Name -like ".env.*" -or
            $File.Name -match '\.(pem|key|pfx|p12)$'
        )

        $AllowedExtension -and
        -not $BlockedFolder -and
        -not $SensitiveFile -and
        $File.Length -le 1MB
    } |
    Sort-Object FullName
)

$Builder = New-Object System.Text.StringBuilder

[void]$Builder.AppendLine("XRPL-UTILITY PROJECT SOURCE")
[void]$Builder.AppendLine("===========================")
[void]$Builder.AppendLine("Export Date: $(Get-Date)")
[void]$Builder.AppendLine("Files Included: $($Files.Count)")
[void]$Builder.AppendLine()

foreach ($File in $Files) {

    $RelativePath = $File.FullName.Substring(
        $SourceFolder.Length
    ).TrimStart('\')

    [void]$Builder.AppendLine()
    [void]$Builder.AppendLine(
        "=================================================="
    )
    [void]$Builder.AppendLine("FILE: $RelativePath")
    [void]$Builder.AppendLine(
        "=================================================="
    )

    try {
        $Content = Get-Content -LiteralPath $File.FullName -Raw -ErrorAction Stop
        [void]$Builder.AppendLine($Content)
    }
    catch {
        [void]$Builder.AppendLine(
            "ERROR READING FILE: $($_.Exception.Message)"
        )
    }
}

# Save as UTF-8
$OutputDirectory = Split-Path -Parent $OutputFile

if (-not (Test-Path -LiteralPath $OutputDirectory)) {
    New-Item -ItemType Directory -Path $OutputDirectory -Force |
        Out-Null
}

[System.IO.File]::WriteAllText(
    $OutputFile,
    $Builder.ToString(),
    [System.Text.UTF8Encoding]::new($false)
)

Write-Host ""
Write-Host "============================================"
Write-Host "XRPL-Utility export completed!"
Write-Host "============================================"
Write-Host "Files exported: $($Files.Count)"
Write-Host "Output: $OutputFile"
Write-Host ""
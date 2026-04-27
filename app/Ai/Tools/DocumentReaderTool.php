<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DocumentReaderTool implements Tool
{
    public function description(): Stringable|string
    {
        return 'Tool untuk membaca dokumen';
    }

    public function handle(Request $request): Stringable|string
    {
        $documentPath = trim($request['document_path'] ?? '');
        $documentType = trim($request['document_type'] ?? '');

        if (!$documentPath || !$documentType) {
            return 'Document path and type are required';
        }

        $filePath = Storage::disk('local')->path($documentPath);

        if (!file_exists($filePath)) {
            return 'Document not found';
        }

        $content = file_get_contents($filePath);
        $content = Str::limit($content, 2000); // Read up to 2000 characters

        $relevantInfo = $this->extractRelevantInfo($content, $documentType);

        return $relevantInfo;
    }

    private function extractRelevantInfo($content, $documentType)
    {
        $relevantInfo = [];

        switch ($documentType) {
            case 'name':
                preg_match('/Nama: (.*)/', $content, $matches);
                $relevantInfo['name'] = $matches[1] ?? 'Not found';
                break;
            case 'email':
                preg_match('/Email: (.*)/', $content, $matches);
                $relevantInfo['email'] = $matches[1] ?? 'Not found';
                break;
            case 'address':
                preg_match('/Alamat: (.*)/', $content, $matches);
                $relevantInfo['address'] = $matches[1] ?? 'Not found';
                break;
            default:
                $relevantInfo['content'] = $content;
                break;
        }

        return json_encode($relevantInfo, JSON_PRETTY_PRINT);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'document_path' => $schema->string()->description('Document path')->required(),
            'document_type' => $schema->string()->description('Document type')->required(),
        ];
    }
}

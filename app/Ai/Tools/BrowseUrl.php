<?php

namespace App\Ai\Tools;

use GuzzleHttp\Client;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Exception\RequestException;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class BrowseUrl implements Tool
{
    public function description(): Stringable|string
    {
        return 'Fetch the content of a web page URL and return its readable text or hyperlinks. Use this to read articles, documentation, or any publicly accessible web page.';
    }

    public function handle(Request $request): Stringable|string
    {
        $url = trim($request['url'] ?? '');
        $extract = trim($request['extract'] ?? 'text');

        if (! $url) {
            return 'Error: url is required.';
        }

        if (! filter_var($url, FILTER_VALIDATE_URL)) {
            return 'Error: Invalid URL format.';
        }

        $scheme = strtolower(parse_url($url, PHP_URL_SCHEME) ?? '');
        if (! in_array($scheme, ['http', 'https'], true)) {
            return 'Error: Only http and https URLs are supported.';
        }

        try {
            $client = new Client([
                'timeout' => 20,
                'connect_timeout' => 10,
                'headers' => [
                    'User-Agent' => 'Mozilla/5.0 (compatible; AgentAI/1.0; +https://github.com)',
                    'Accept' => 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language' => 'en-US,en;q=0.5',
                ],
                'allow_redirects' => ['max' => 5, 'strict' => false],
                'verify' => true,
            ]);

            $response = $client->get($url);
            $statusCode = $response->getStatusCode();

            if ($statusCode >= 400) {
                return "Error: Server returned HTTP {$statusCode}.";
            }

            $html = (string) $response->getBody();

            if ($extract === 'links') {
                return $this->extractLinks($html, $url);
            }

            return $this->extractText($html);
        } catch (ConnectException $e) {
            return 'Error: Could not connect to URL — '.$e->getMessage();
        } catch (RequestException $e) {
            return 'Error: HTTP request failed — '.$e->getMessage();
        } catch (\Throwable $e) {
            return 'Error: '.$e->getMessage();
        }
    }

    private function extractText(string $html): string
    {
        $html = preg_replace('/<script[^>]*>.*?<\/script>/si', '', $html);
        $html = preg_replace('/<style[^>]*>.*?<\/style>/si', '', $html);
        $html = preg_replace('/<head[^>]*>.*?<\/head>/si', '', $html);
        $html = preg_replace('/<nav[^>]*>.*?<\/nav>/si', '', $html);
        $html = preg_replace('/<footer[^>]*>.*?<\/footer>/si', '', $html);
        $text = strip_tags($html);
        $text = html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $text = preg_replace('/[ \t]+/', ' ', $text);
        $text = preg_replace('/(\r?\n\s*){3,}/', "\n\n", $text);
        $text = trim($text);

        if (strlen($text) > 3000) {
            $text = substr($text, 0, 3000)."\n\n[Content truncated — reduced to fit broadcast limits]";
        }

        return $text ?: 'No readable text content found on this page.';
    }

    private function extractLinks(string $html, string $baseUrl): string
    {
        preg_match_all('/<a[^>]+href=["\']([^"\'#][^"\']*)["\'][^>]*>(.*?)<\/a>/si', $html, $matches);

        $parsed = parse_url($baseUrl);
        $base = ($parsed['scheme'] ?? 'https').'://'.($parsed['host'] ?? '');

        $links = [];
        foreach ($matches[1] as $i => $href) {
            $href = trim($href);
            if (! $href || str_starts_with($href, 'javascript:') || str_starts_with($href, 'mailto:')) {
                continue;
            }
            if (! str_starts_with($href, 'http')) {
                $href = $base.'/'.ltrim($href, '/');
            }
            $label = trim(strip_tags($matches[2][$i]));
            $label = preg_replace('/\s+/', ' ', $label);
            if ($label && strlen($label) > 1) {
                $links[] = "{$label}: {$href}";
            }
        }

        $links = array_unique($links);

        if (empty($links)) {
            return 'No links found on the page.';
        }

        $result = implode("\n", array_slice($links, 0, 30));
        $total = count($links);

        if ($total > 30) {
            $result .= "\n\n[Showing 30 of {$total} links]";
        }

        return $result;
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'url' => $schema->string()->description('The full URL to browse, must start with http:// or https://')->required(),
            'extract' => $schema->string()->description('What to extract: "text" returns readable page content (default), "links" returns all hyperlinks with labels')->required(),
        ];
    }
}

import Foundation

struct Post: Decodable, Identifiable {
    let slug: String
    let title: String
    let category: String
    let url: URL
    var id: String { slug }
}

func loadPosts() async throws -> [Post] {
    let url = URL(string:
        "https://wanqingrongruo.github.io/RONI_BLOG/api/posts.json"
    )!
    let (data, response) = try await URLSession.shared.data(from: url)
    guard let http = response as? HTTPURLResponse,
          http.statusCode == 200 else {
        throw URLError(.badServerResponse)
    }
    return try JSONDecoder().decode([Post].self, from: data)
}

let posts = try await loadPosts()
for post in posts {
    print("[\(post.category)] \(post.title)\n\(post.url)")
}

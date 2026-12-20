写列表之前，我习惯先看响应。打开[博客 JSON](../../api/posts.json)，顶层是一个数组。先取用标题、分类、链接和稳定标识，其他字段交给解码器忽略。

```swift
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
```

## 为什么先判断状态码

如果地址里漏了仓库名，服务器可能返回一份 HTML 格式的 404 页面。URLSession 已经成功收到了响应，直接解码就会得到一个看起来像数据格式错误的异常。

先看状态码，再看响应类型，最后检查字段名。这样就能把「网址写错」和「模型写错」分开定位。

## 一个小练习

在 SwiftUI 的 `.task` 里调用 `loadPosts()`，先用 `List` 和 `Link` 把标题变成能打开的链接。然后在博客上发一条新闻，等部署完成，再刷新列表。网页和 App 会同时多出一条记录。
